// Wire types generated from contracts/openapi.yaml (npm run contract:types).
// Runtime shapes are checked against contracts/zod/index.ts in client.ts.
import type { components } from './schema';

export type Schemas = components['schemas'];
export type Me = Schemas['Me'];
export type User = Schemas['User'];
export type PropertyScope = Schemas['PropertyScope'];
export type Property = Schemas['Property'];
export type PropertyPage = Schemas['PropertyPage'];
export type Unit = Schemas['Unit'];
export type UnitPage = Schemas['UnitPage'];
export type UnitDetail = Schemas['UnitDetail'];
export type RoomDetail = UnitDetail['rooms'][number];
export type BedSpace = Schemas['BedSpace'];
export type Occupancy = Schemas['Occupancy'];
export type OccupancyPage = Schemas['OccupancyPage'];
export type Tenant = Schemas['Tenant'];
export type Statement = Schemas['Statement'];
export type StatementPage = Schemas['StatementPage'];
export type BillItem = Schemas['BillItem'];
export type Payment = Schemas['Payment'];
export type PaymentPage = Schemas['PaymentPage'];
export type CreatePayment = Schemas['CreatePayment'];
export type CreditRefund = Schemas['CreditRefund'];
export type CreditRefundPage = Schemas['CreditRefundPage'];
export type MutationResult = Schemas['MutationResult'];
export type Problem = Schemas['Problem'];
export type ProblemCode = Problem['code'];
export type Role = Schemas['Role'];
export type Inspection = Schemas['Inspection'];
export type InspectionPage = Schemas['InspectionPage'];
export type ConditionRecord = Schemas['ConditionRecord'];
export type DamageReport = Schemas['DamageReport'];
export type VerifiedCharge = Schemas['VerifiedCharge'];
export type PostVerifiedCharge = Schemas['PostVerifiedCharge'];
