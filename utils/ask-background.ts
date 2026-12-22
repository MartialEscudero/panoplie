import { browser } from 'wxt/browser';

// The background answers { value } or { error }: an error thrown there would lose its message on the way.
export async function askBackground<Value>(message: object): Promise<Value> {
  const answer = (await browser.runtime.sendMessage(message)) as
    { value: Value } | { error: string } | undefined;
  if (answer === undefined) {
    throw new Error('The background did not answer.');
  }
  if ('error' in answer) {
    throw new Error(answer.error);
  }
  return answer.value;
}
