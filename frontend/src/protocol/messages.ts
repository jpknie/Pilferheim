type EmptyData = Record<string, never>;

type Message<Type extends string, Target extends string, Action extends string, Data> = Readonly<{
  message_id: string;
  type: Type;
  target: Target;
  action: Action;
  data: Readonly<Data>;
}>;

export type OutgoingMessage =
  | Message<'command', 'lobby', 'join', { name: string }>
  | Message<'command', 'lobby', 'leave', EmptyData>
  | Message<'command', 'player', 'move', { x: number; y: number }>
  | Message<'command', 'player', 'attack', { target_id: number }>
  | Message<'command', 'turn', 'end_turn', EmptyData>;

type CommandError<Command extends OutgoingMessage = OutgoingMessage> =
  Command extends OutgoingMessage
    ? Message<'error', Command['target'], Command['action'], { code: string; message: string }>
      & { readonly reply_to: string }
    : never;

type GameEvent =
  | Message<'event', 'turn', 'changed', { active_player_id: number }>
  | Message<'event', 'entity', 'moved', { entity_id: number; x: number; y: number }>
  | Message<'event', 'game', 'narrative', { text: string }>;

export type IncomingMessage = CommandError | (GameEvent & { readonly reply_to?: string });

function command<Target extends string, Action extends string, Data>(
  target: Target, action: Action, data: Data,
): Message<'command', Target, Action, Data> {
  return { message_id: crypto.randomUUID(), type: 'command', target, action, data };
}

export const ClientMessages = {
  join: (name: string) => command('lobby', 'join', { name }),
  leave: () => command('lobby', 'leave', {}),
  move: (x: number, y: number) => command('player', 'move', { x, y }),
  attack: (targetId: number) => command('player', 'attack', { target_id: targetId }),
  endTurn: () => command('turn', 'end_turn', {}),
} satisfies Record<string, (...args: never[]) => OutgoingMessage>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

type DataCheck = (value: unknown) => boolean;
type DataChecks = Readonly<Record<string, DataCheck>>;

const commands: ReadonlyMap<string, DataChecks> = new Map<string, DataChecks>([
  ['lobby.join', { name: isText }],
  ['lobby.leave', {}],
  ['player.move', { x: Number.isSafeInteger, y: Number.isSafeInteger }],
  ['player.attack', { target_id: Number.isSafeInteger }],
  ['turn.end_turn', {}],
]);

const events: ReadonlyMap<string, DataChecks> = new Map<string, DataChecks>([
  ['turn.changed', { active_player_id: Number.isSafeInteger }],
  ['entity.moved', { entity_id: Number.isSafeInteger, x: Number.isSafeInteger, y: Number.isSafeInteger }],
  ['game.narrative', { text: isText }],
]);

function matchesData(data: Record<string, unknown>, checks: DataChecks): boolean {
  const entries = Object.entries(checks);
  return Object.keys(data).length === entries.length &&
    entries.every(([key, check]) => Object.hasOwn(data, key) && check(data[key]));
}

function route(message: Record<string, unknown>): string | undefined {
  const { target, action } = message;
  if (!isText(target) || !isText(action) || target.includes('.') || action.includes('.')) return;
  return `${target}.${action}`;
}

export function isOutgoingMessage(value: unknown): value is OutgoingMessage {
  if (!isRecord(value) || Object.keys(value).length !== 5 ||
      !isText(value.message_id) || value.type !== 'command' || !isRecord(value.data)) return false;

  const checks = commands.get(route(value) ?? '');
  return checks !== undefined && matchesData(value.data, checks);
}

function isIncomingMessage(value: unknown): value is IncomingMessage {
  if (!isRecord(value) || !isText(value.message_id) || !isRecord(value.data)) return false;

  const hasReply = Object.hasOwn(value, 'reply_to');
  if (Object.keys(value).length !== (hasReply ? 6 : 5) ||
      (hasReply && !isText(value.reply_to))) return false;

  const key = route(value) ?? '';
  if (value.type === 'error') {
    return hasReply && commands.has(key) &&
      matchesData(value.data, { code: isText, message: isText });
  }
  if (value.type !== 'event') return false;

  const checks = events.get(key);
  return checks !== undefined && matchesData(value.data, checks);
}

export function parseServerMessage(text: unknown): IncomingMessage | undefined {
  if (typeof text !== 'string') return;

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return;
  }

  return isIncomingMessage(value) ? value : undefined;
}
