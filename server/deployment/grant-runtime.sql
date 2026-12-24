GRANT SELECT, INSERT, UPDATE, DELETE ON public.faculties TO ubd_academic_runtime;
GRANT SELECT, INSERT, UPDATE ON public.students, public.staff_accounts,
  public.staff_invitations, public.staff_sessions TO ubd_academic_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_photos, public.staff_photos TO ubd_academic_runtime;
