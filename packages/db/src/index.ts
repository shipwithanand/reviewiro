import type { Database } from "./database.types";

export type { Database, Json } from "./database.types";

type PublicSchema = Database["public"];

/** A row as read from a table, e.g. `Row<"reviews">`. */
export type Row<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];

/** What the server passes when inserting into a table. */
export type Insert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];

/** What the server passes when updating a table. */
export type Update<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];

/** A database enum, e.g. `Enum<"review_status">`. */
export type Enum<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];

/** The inbox's three tabs. Worked out by the database from a review's status. */
export type InboxTab = "needs_reply" | "replied" | "needs_fix";
