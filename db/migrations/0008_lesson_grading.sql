-- 0008: grade lesson knowledge checks without opening answer keys to the app role.
-- The function only reveals the right answer and explanation for checks the learner has just answered,
-- in lessons the caller's institution can see, and records progress for the calling user.
create or replace function grade_lesson(p_lesson uuid, p_answers jsonb)
returns table(check_id uuid, chosen int, correct_index int, is_correct boolean, explanation text)
language plpgsql security definer set search_path = public as $$
declare uid uuid := nullif(current_setting('app.user_id', true), '')::uuid;
        inst uuid := nullif(current_setting('app.institution_id', true), '')::uuid;
        total int; right_n int;
begin
  if uid is null or inst is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from lessons l join courses c on c.id = l.course_id
                 where l.id = p_lesson and l.status = 'published' and (c.institution_id is null or c.institution_id = inst)) then
    raise exception 'lesson not found';
  end if;
  return query
    select lc.id, (p_answers ->> lc.id::text)::int, lc.answer_index, (p_answers ->> lc.id::text)::int = lc.answer_index, lc.explanation
    from lesson_checks lc where lc.lesson_id = p_lesson and p_answers ? lc.id::text order by lc.id;
  select count(*), count(*) filter (where (p_answers ->> lc.id::text)::int = lc.answer_index) into total, right_n
    from lesson_checks lc where lc.lesson_id = p_lesson;
  insert into lesson_progress(user_id, lesson_id, institution_id, status, score, updated_at)
    values (uid, p_lesson, inst, 'completed', case when total = 0 then 100 else round(100.0 * right_n / total, 2) end, now())
    on conflict (user_id, lesson_id) do update set status = 'completed', score = greatest(coalesce(lesson_progress.score, 0), excluded.score), updated_at = now();
end $$;
revoke all on function grade_lesson(uuid, jsonb) from public;
grant execute on function grade_lesson(uuid, jsonb) to medcodeiq_app;
