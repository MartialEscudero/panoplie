import { errors, load } from 'exifreader';
import { summarizeMetadata, type MetadataSummary } from './media';

export type Outcome<Value> = { value: Value } | { error: string };

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function outcome<Value>(work: Promise<Value>): Promise<Outcome<Value>> {
  try {
    return { value: await work };
  } catch (error: unknown) {
    return { error: errorText(error) };
  }
}

export async function readMetadata(bytes: ArrayBuffer): Promise<MetadataSummary> {
  try {
    return summarizeMetadata(await load(bytes, { expanded: true, async: true }));
  } catch (error: unknown) {
    if (error instanceof errors.MetadataMissingError) {
      return { details: [], location: null, all: [] };
    }
    throw error;
  }
}
