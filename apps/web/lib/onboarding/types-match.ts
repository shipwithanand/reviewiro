/**
 * Fails to compile if @reviewiro/core and the database disagree on a name.
 * (The business type was once "services" in core and "home_services" in the
 * database. This stops that from happening again.)
 */

import type { Industry, ReplyTone } from "@reviewiro/core";
import type { Enum } from "@reviewiro/db";
import type { MemberRole } from "./steps";

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

export const industriesMatchDatabase: Same<Industry, Enum<"business_type">> = true;
export const tonesMatchDatabase: Same<ReplyTone, Enum<"reply_tone">> = true;
export const rolesMatchDatabase: Same<MemberRole, Enum<"member_role">> = true;
