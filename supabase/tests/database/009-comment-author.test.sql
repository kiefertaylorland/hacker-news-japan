begin;
set search_path = public, extensions, tests;
select plan(5);
select tests.create_supabase_user('author-github@example.com') as github \gset
select tests.create_supabase_user('author-email@example.com') as email \gset
insert into auth.identities (provider_id, user_id, provider, identity_data, last_sign_in_at)
  values ('author-1', :'github', 'github', '{"sub":"author-1","user_name":"real-login"}', now());
-- What a user can do to their own metadata through the Auth API.
update auth.users set raw_user_meta_data = '{"user_name":"victim"}' where id in (:'github', :'email');
select tests.authenticate_as(:'github'::uuid);
select lives_ok(format('insert into public.comments (story_id,user_id,author,body) values (''901'',%L,''victim'',''Hello'')', :'github'), 'GitHub user can post');
select is((select author from public.comments where story_id='901'), 'real-login', 'author comes from the GitHub identity, not the request or user metadata');
select tests.authenticate_as(:'email'::uuid);
select lives_ok(format('insert into public.comments (story_id,user_id,author,body) values (''902'',%L,''victim'',''Hello'')', :'email'), 'user without a GitHub identity can post');
select is((select author from public.comments where story_id='902'), 'Unknown user', 'a user without a GitHub identity cannot choose a name');
select throws_ok('select private.set_comment_author()', '42501', null, 'the trigger function cannot be called directly');
select * from finish();
rollback;
