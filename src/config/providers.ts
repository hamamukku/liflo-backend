// src/config/providers.ts
import { env } from './env.js';
import { logger } from './logger.js';
import type {
  IGoalsRepo, IRecordsRepo, IUsersRepo,
  Goal, RecordEntity, User, GoalStatus
} from '../repositories/index.js';

// ----------------- メモリ実装（fallback 用） -----------------
type Mem = {
  users: Map<string, { id: string; nickname: string; pinHash?: string; pinPlain?: string }>;
  goals: Map<string, Goal[]>;
  records: RecordEntity[];
};
const g = globalThis as any;
if (!g.__PROVIDERS_MEM__) g.__PROVIDERS_MEM__ = { users: new Map(), goals: new Map(), records: [] } as Mem;
const mem: Mem = g.__PROVIDERS_MEM__;

const goalsMem: IGoalsRepo = {
  async list(userId: string) { return mem.goals.get(userId) ?? []; },
  async create(input: { userId: string; content: string; status: GoalStatus; reasonU?: string }) {
    const now = new Date().toISOString();
    const goal: Goal = {
      id: `g_${Math.random().toString(36).slice(2,10)}`,
      userId: input.userId, content: input.content, status: input.status,
      reasonU: input.reasonU, createdAt: now, updatedAt: now
    };
    const arr = mem.goals.get(input.userId) ?? [];
    arr.push(goal); mem.goals.set(input.userId, arr); return goal;
  },
  async update(id: string, patch: Partial<Goal> & { userId?: string }) {
    const userId = patch.userId!; const arr = mem.goals.get(userId) ?? [];
    const idx = arr.findIndex(g => g.id === id); if (idx < 0) throw new Error('Goal not found');
    const updated: Goal = { ...arr[idx], ...patch, updatedAt: new Date().toISOString() } as Goal;
    arr[idx] = updated; mem.goals.set(userId, arr); return updated;
  }
};
const recordsMem: IRecordsRepo = {
  async create(input: Omit<RecordEntity,'id'>) {
    const rec: RecordEntity = { id: `r_${Math.random().toString(36).slice(2,10)}`, ...input };
    mem.records.push(rec); return rec;
  }
};
const usersMem: IUsersRepo = {
  async findByNickname(nickname: string) {
    const u = [...mem.users.values()].find(x => x.nickname === nickname);
    return u ? { id: u.id, nickname: u.nickname, pinHash: u.pinHash } as User : null;
  },
  async create(input: { nickname: string; pinHash?: string; pinPlain?: string }) {
    const id = `u_${Math.random().toString(36).slice(2,10)}`;
    mem.users.set(id, { id, nickname: input.nickname, pinHash: input.pinHash, pinPlain: input.pinPlain });
    return { id, nickname: input.nickname, pinHash: input.pinHash } as User;
  }
};

export let repos: { goals: IGoalsRepo; records: IRecordsRepo; users: IUsersRepo } = {
  goals: goalsMem, records: recordsMem, users: usersMem
};

// ----------------- AI Provider（メモリ） -----------------
export interface IAIProvider {
  evaluate(input: { challengeU: number; skillU: number; reasonU?: string }): Promise<{
    aiChallenge: number; aiSkill: number; aiComment: string; regoalAI?: string;
  }>;
}
class MemAIProvider implements IAIProvider {
  async evaluate(input: { challengeU: number; skillU: number; reasonU?: string }) {
    const aiChallenge = Math.min(7, Math.max(1, Math.round((input.challengeU + 1) / 2)));
    const aiSkill     = Math.min(7, Math.max(1, Math.round((input.skillU + 1) / 2)));
    const aiComment   = `dev-mem: c=${input.challengeU}, s=${input.skillU}, reason=${input.reasonU ?? '-'}`;
    const regoalAI    = aiChallenge <= 2 ? '目標の刻み幅を下げよう' : undefined;
    return { aiChallenge, aiSkill, aiComment, regoalAI };
  }
}
export let ai: IAIProvider = new MemAIProvider();

// --- dynamic provider selection ---
try {
  const dbProvider = (env.DB_PROVIDER ?? 'memory').toLowerCase();

  if (dbProvider === 'firestore') {
    const { goalsFirestore }   = await import('../repositories/firestore/goals.repo.js');
    const { recordsFirestore } = await import('../repositories/firestore/records.repo.js');
    const { usersFirestore }   = await import('../repositories/firestore/users.repo.js');
    repos = { goals: goalsFirestore, records: recordsFirestore, users: usersFirestore };
    logger.info('DB provider: Firestore');
  } else if (dbProvider === 'postgres' || dbProvider === 'sqlite') {
    // Prisma 実装：postgres ディレクトリだが SQLite と共用
    const { goalsPostgres: goals }   = await import('../repositories/postgres/goals.repo.js');
    const { recordsPostgres: records } = await import('../repositories/postgres/records.repo.js');
    const { usersPostgres: users }   = await import('../repositories/postgres/users.repo.js');
    repos = { goals, records, users };
    logger.info({ provider: dbProvider }, 'DB provider: Prisma');
  } else {
    logger.info('DB provider: memory (default)');
  }
} catch (e) {
  // prisma.client.ts が throw してきた場合もここで受ける
  logger.warn({ err: e, provider: env.DB_PROVIDER }, 'DB provider selection failed; falling back to memory.');
}

try {
  const aiProvider = (env.AI_PROVIDER ?? 'mock').toLowerCase();
  if (aiProvider === 'openai' && env.OPENAI_API_KEY) {
    const { OpenAIProvider } = await import('../services/ai/openai.provider.js');
    ai = new OpenAIProvider(env.OPENAI_API_KEY);
    logger.info('AI provider: OpenAI');
  } else {
    logger.info('AI provider: mock (memory)');
  }
} catch (e) {
  logger.warn({ err: e }, 'AI provider selection failed; using mock.');
}
