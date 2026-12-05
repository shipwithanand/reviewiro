import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/inbox/AppShell";
import { Stars, timeAgo } from "@/components/inbox/bits";
import { ReplyEditor } from "@/components/inbox/ReplyEditor";
import { requireSession } from "@/lib/auth/session";
import { loadInbox } from "@/lib/inbox/read";
import { canApprove } from "@/lib/inbox/service";
import { currentStep, homePath } from "@/lib/onboarding/steps";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function EditReplyPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, state } = await requireSession();
  if (!state || currentStep(state) !== "done") redirect(homePath(state));
  const { id } = await params;

  const data = await loadInbox(await createSupabaseServerClient(), state.orgId);
  const item = data.items.find((i) => i.id === id);
  if (!item || item.tab === "replied") notFound();
  const tab = item.tab === "needs_fix" ? "needs_fix" : "needs_reply";
  const location = data.locations.find((l) => l.title === item.locationTitle);
  const phones = [data.org.phone, location?.phone].filter((p): p is string => !!p?.trim());
  const initialText = item.draft?.body ?? item.fix?.suggestion?.body ?? item.fix?.sent ?? "";

  return (
    <AppShell businessName={data.org.name} userName={user.displayName ?? user.email} isOwner={state.role === "owner"}>
      <div className="edit-wrap">
        <Link href={`/inbox?tab=${tab}&r=${item.id}`} className="back-link">
          ← Back to inbox
        </Link>
        <div className="edit-card">
          <h1 className="edit-name">
            {item.reviewerName ?? "Anonymous"} <Stars rating={item.starRating} />
          </h1>
          <p className="meta">
            Google{item.locationTitle ? ` · ${item.locationTitle}` : ""} · {timeAgo(item.createdAt)}
          </p>
          <blockquote className="review-text">{item.comment ? `“${item.comment}”` : "Rating only, no words."}</blockquote>
          <ReplyEditor
            reviewId={item.id}
            initialText={initialText}
            industry={data.org.industry ?? "other"}
            phones={phones}
            canApprove={canApprove(state.role)}
            tab={tab}
          />
        </div>
      </div>
    </AppShell>
  );
}
