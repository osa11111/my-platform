import { trpc } from "@/lib/trpc";
import { TRPCClientError } from "@trpc/client";
import { useCallback, useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";

type UseAuthOptions = {
  /** توجيه المستخدم لصفحة الدخول إذا لم يكن مسجلاً */
  redirectOnUnauthenticated?: boolean;
  /** مسار التوجيه الافتراضي */
  redirectPath?: string;
};

/**
 * Hook مخصص لإدارة حالة المصادقة (Auth) في التطبيق.
 * يدعم نظام تسجيل الدخول المحلي الجديد.
 */
export function useAuth(options?: UseAuthOptions) {
  const { 
    redirectOnUnauthenticated = false, 
    redirectPath = "/login" 
  } = options ?? {};
  
  const utils = trpc.useUtils();
  const location = useLocation();

  // استعلام لجلب بيانات المستخدم الحالي
  const meQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });

  // عملية تسجيل الخروج
  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      utils.auth.me.setData(undefined, null);
    },
  });

  /**
   * دالة تسجيل الخروج
   */
  const logout = useCallback(async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch (error: unknown) {
      if (
        error instanceof TRPCClientError &&
        error.data?.code === "UNAUTHORIZED"
      ) {
        return;
      }
      throw error;
    } finally {
      utils.auth.me.setData(undefined, null);
      await utils.auth.me.invalidate();
      window.location.href = "/login";
    }
  }, [logoutMutation, utils]);

  /**
   * تجميع حالة المصادقة الحالية
   */
  const state = useMemo(() => {
    return {
      user: meQuery.data ?? null,
      loading: meQuery.isLoading || logoutMutation.isPending,
      error: meQuery.error ?? logoutMutation.error ?? null,
      isAuthenticated: Boolean(meQuery.data),
    };
  }, [
    meQuery.data,
    meQuery.error,
    meQuery.isLoading,
    logoutMutation.error,
    logoutMutation.isPending,
  ]);

  /**
   * مراقبة حالة المصادقة والتوجيه التلقائي
   */
  useEffect(() => {
    if (!redirectOnUnauthenticated) return;
    if (meQuery.isLoading || logoutMutation.isPending) return;
    if (state.user) return;
    if (typeof window === "undefined") return;
    
    // منع التوجيه اللانهائي إذا كان المستخدم بالفعل في صفحة الدخول أو التسجيل
    if (location.pathname === "/login" || location.pathname === "/register") return;

    window.location.href = redirectPath;
  }, [
    redirectOnUnauthenticated,
    redirectPath,
    logoutMutation.isPending,
    meQuery.isLoading,
    state.user,
    location.pathname,
  ]);

  return {
    ...state,
    refresh: () => meQuery.refetch(),
    logout,
  };
}
