-- Document originals and extracted metadata are written only by trusted server routes.
-- Browser users may only change the document review status through the review action.
revoke insert, update on public.documents from anon, authenticated;
grant update (review_status) on public.documents to authenticated;
