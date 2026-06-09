import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type AuthContextType = {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signUp: (email: string, password: string, userData: any) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("lifeflow_mock_session");
    if (saved) {
      try {
        return JSON.parse(saved).user;
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  const [session, setSession] = useState<Session | null>(() => {
    const saved = localStorage.getItem("lifeflow_mock_session");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const savedMock = localStorage.getItem("lifeflow_mock_session");
    if (savedMock) {
      setIsLoading(false);
      return;
    }

    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        // If we have a local mock session, do not override it with Supabase changes
        const isMockActive = !!localStorage.getItem("lifeflow_mock_session");
        if (!isMockActive) {
          setSession(session);
          setUser(session?.user ?? null);
          setIsLoading(false);
          
          if (event === 'SIGNED_IN') {
            toast.success('Signed in successfully!');
            navigate('/');
          }
          if (event === 'SIGNED_OUT') {
            toast.success('Signed out successfully!');
            navigate('/login');
          }
        }
      }
    );

    // THEN check for existing session
    const isMockActive = !!localStorage.getItem("lifeflow_mock_session");
    if (!isMockActive) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);
      }).catch(err => {
        console.warn("Could not retrieve Supabase session, running in offline mode.", err);
        setIsLoading(false);
      });
    } else {
      setIsLoading(false);
    }

    return () => subscription.unsubscribe();
  }, [navigate]);

  const signUp = async (email: string, password: string, userData: any) => {
    try {
      setIsLoading(true);
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData,
        },
      });

      if (error) throw error;
      toast.success("Registration successful! Please check your email to verify your account.");
    } catch (error: any) {
      console.warn("Supabase signup failed. Checking network for offline test mode...", error);
      if (error.message?.includes("Failed to fetch") || error.name === "TypeError" || !navigator.onLine) {
        // Mock offline session
        const mockUser: User = {
          id: "mock-user-12345",
          app_metadata: {},
          user_metadata: {
            full_name: userData.fullName || "Offline Test Donor",
            phone_number: userData.phone || "9876543210"
          },
          aud: "authenticated",
          created_at: new Date().toISOString(),
          email: email,
          role: "authenticated",
          updated_at: new Date().toISOString(),
        };

        const mockSession: Session = {
          access_token: "mock-access-token",
          token_type: "bearer",
          expires_in: 3600,
          refresh_token: "mock-refresh-token",
          user: mockUser,
        };

        localStorage.setItem("lifeflow_mock_session", JSON.stringify(mockSession));
        setSession(mockSession);
        setUser(mockUser);
        toast.info("Supabase offline. Signed up in Local Offline Test Mode.");
        navigate('/');
        return;
      }
      toast.error(error.message || "An error occurred during signup");
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
    } catch (error: any) {
      console.warn("Supabase login failed. Checking network for offline test mode...", error);
      if (error.message?.includes("Failed to fetch") || error.name === "TypeError" || !navigator.onLine) {
        // Mock offline session
        const mockUser: User = {
          id: "mock-user-12345",
          app_metadata: {},
          user_metadata: {
            full_name: "Test Donor",
            phone_number: "9876543210"
          },
          aud: "authenticated",
          created_at: new Date().toISOString(),
          email: email,
          role: "authenticated",
          updated_at: new Date().toISOString(),
        };

        const mockSession: Session = {
          access_token: "mock-access-token",
          token_type: "bearer",
          expires_in: 3600,
          refresh_token: "mock-refresh-token",
          user: mockUser,
        };

        localStorage.setItem("lifeflow_mock_session", JSON.stringify(mockSession));
        setSession(mockSession);
        setUser(mockUser);
        toast.info("Supabase offline. Signed in in Local Offline Test Mode.");
        navigate('/');
        return;
      }
      toast.error(error.message || "An error occurred during login");
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setIsLoading(true);
      localStorage.removeItem("lifeflow_mock_session");
      if (user?.id === "mock-user-12345") {
        setSession(null);
        setUser(null);
        toast.success("Signed out successfully (Offline Test Mode)!");
        navigate('/login');
        return;
      }
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error: any) {
      console.warn("Supabase signout failed. Resetting states locally.", error);
      localStorage.removeItem("lifeflow_mock_session");
      setSession(null);
      setUser(null);
      navigate('/login');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        signUp,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
