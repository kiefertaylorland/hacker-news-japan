-- comments.author is public, but the insert policy only checks user_id, so a
-- signed-in user could call the Data API directly and post under any name.
-- Set it from the GitHub identity instead. auth.users.raw_user_meta_data also
-- holds the username, but users can edit that themselves, so it is not used.
-- Only this lookup needs elevated access to the auth schema.
create function private.set_comment_author()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  new.author := coalesce(
    (
      select nullif(btrim(identities.identity_data ->> 'user_name'), '')
      from auth.identities
      where identities.user_id = new.user_id and identities.provider = 'github'
      order by identities.last_sign_in_at desc nulls last
      limit 1
    ),
    'Unknown user'
  );
  return new;
end;
$$;
revoke all on function private.set_comment_author() from public;

create trigger comments_set_author
  before insert on public.comments
  for each row execute function private.set_comment_author();
