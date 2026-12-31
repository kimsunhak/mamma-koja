export type ActionFailure = { ok: false; message: string };
export type ActionResult = { ok: true } | ActionFailure;
