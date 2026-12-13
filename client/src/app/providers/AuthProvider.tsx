import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getCurrentUser,
  resendOtpCode,
  signInUser,
  signOutUser,
  signUpUser,
  verifyOtpCode,
} from "../../features/auth/api/auth.api";
import { AuthContext } from "../../features/auth/hooks/auth-context";
import type {
  AuthUser,
  ResendOtpPayload,
  SignInPayload,
  SignUpPayload,
  VerifyOtpPayload,
} from "../../features/auth/types/auth.types";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const initSession = async () => {
      try {
        const currentUser = await getCurrentUser();
        if (isMounted) {
          setUser(currentUser);
        }
      } catch {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void initSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const signIn = useCallback(async (payload: SignInPayload) => {
    const loggedInUser = await signInUser(payload);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const signUp = useCallback(async (payload: SignUpPayload) => {
    return signUpUser(payload);
  }, []);

  const verifyOtp = useCallback(async (payload: VerifyOtpPayload) => {
    const verifiedUser = await verifyOtpCode(payload);
    setUser(verifiedUser);
    return verifiedUser;
  }, []);

  const resendOtp = useCallback(async (payload: ResendOtpPayload) => {
    await resendOtpCode(payload);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await signOutUser();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      signIn,
      signUp,
      verifyOtp,
      resendOtp,
      signOut,
      refreshUser,
    }),
    [
      user,
      isLoading,
      signIn,
      signUp,
      verifyOtp,
      resendOtp,
      signOut,
      refreshUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
