create or replace function public.add_savings_goal_contribution(
  p_goal_id uuid,
  p_amount numeric,
  p_note text default ''
) returns void
language plpgsql
security invoker
set search_path = public
as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Contribution must be greater than zero'; end if;
  update public.savings_goals
    set current_amount = current_amount + p_amount
    where id = p_goal_id and user_id = v_user;
  if not found then raise exception 'Savings goal not found'; end if;
  insert into public.savings_goal_contributions(user_id,goal_id,amount,note,contributed_on)
    values(v_user,p_goal_id,p_amount,coalesce(p_note,''),current_date);
end;
$$;
grant execute on function public.add_savings_goal_contribution(uuid,numeric,text) to authenticated;