import { Homestay } from '@homestay/shared-types';
import { CreateHomestayInput } from '@homestay/shared-validation';

export const HOMESTAY_REPOSITORY = Symbol('HOMESTAY_REPOSITORY');

export interface CreateHomestayRecordInput extends CreateHomestayInput {
  hostId: string;
  hostName: string;
}

export interface IHomestayRepository {
  getDriverName(): string;
  findAllActive(): Promise<Homestay[]>;
  findByHostId(hostId: string): Promise<Homestay[]>;
  findByIdOrSlug(idOrSlug: string): Promise<Homestay | null>;
  create(input: CreateHomestayRecordInput): Promise<Homestay>;
  update(id: string, patch: Partial<Homestay>): Promise<Homestay | null>;
  delete(id: string): Promise<boolean>;
  count(): Promise<number>;
}
