export function canEditProjects() {
  try {
    const user = JSON.parse(localStorage.getItem('eventhub_user'));
    return ['admin', 'super_admin', 'branch_admin'].includes(user?.role);
  } catch {
    return false;
  }
}
