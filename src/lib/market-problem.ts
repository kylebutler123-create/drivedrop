export class Problem extends Error {}
export function ensure(v:unknown, reason="This action is unavailable. Please refresh and try again."):asserts v {
 if(!v) throw new Problem(reason)
}
