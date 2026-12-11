export async function fetchReservationsForUser(supabase, user, customerId) {
  const ownerIds = [...new Set([user?.id, customerId].filter(Boolean))];
  if (!supabase || ownerIds.length === 0) {
    return { data: [], error: null };
  }

  const ownerFilters = ownerIds
    .flatMap((id) => [`user_id.eq.${id}`, `customer_id.eq.${id}`])
    .join(',');

  const result = await supabase
    .from('reservations')
    .select('*')
    .or(ownerFilters)
    .order('created_at', { ascending: false });

  if (result.error || result.data?.length || !user?.email) {
    return result;
  }

  return supabase
    .from('reservations')
    .select('*')
    .ilike('customer_email', user.email)
    .order('created_at', { ascending: false });
}
