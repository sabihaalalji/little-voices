import { useEffect, useState } from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const dashboardRoutes = {
  parent: "/parent-dashboard",
  therapist: "/therapist-dashboard",
  admin: "/admin-dashboard"
};

function ProtectedRoute({
  children,
  allowedRoles,
  requireChildOwnership = false
}) {
  const [access, setAccess] = useState({
    loading: true,
    allowed: false,
    role: null,
    reason: ""
  });

  const location = useLocation();
  const { childId } = useParams();

  const allowedRoleKey = allowedRoles.join(",");

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!isMounted) return;

      if (!user) {
        setAccess({
          loading: false,
          allowed: false,
          role: null,
          reason: "not-logged-in"
        });
        return;
      }

      try {
        // First check whether this is an admin account.
        const adminSnapshot = await getDoc(
          doc(db, "admins", user.uid)
        );

        let role;
        let accountStatus = "active";

        if (
          adminSnapshot.exists() &&
          adminSnapshot.data().role === "admin"
        ) {
          role = "admin";
        } else {
          // Otherwise, read the normal user profile.
          const userSnapshot = await getDoc(
            doc(db, "users", user.uid)
          );

          if (!userSnapshot.exists()) {
            if (isMounted) {
              setAccess({
                loading: false,
                allowed: false,
                role: null,
                reason: "profile-not-found"
              });
            }
            return;
          }

          const userData = userSnapshot.data();

          role = userData.role;
          accountStatus = userData.accountStatus;
        }

        if (accountStatus !== "active") {
          if (isMounted) {
            setAccess({
              loading: false,
              allowed: false,
              role,
              reason: "account-not-active"
            });
          }
          return;
        }

        // Check whether this role can access the requested page.
        if (!allowedRoleKey.split(",").includes(role)) {
          if (isMounted) {
            setAccess({
              loading: false,
              allowed: false,
              role,
              reason: "wrong-role"
            });
          }
          return;
        }

        // Child Space is only available to the parent
        // who owns the selected child profile.
        if (requireChildOwnership) {
          if (!childId) {
            if (isMounted) {
              setAccess({
                loading: false,
                allowed: false,
                role,
                reason: "child-not-selected"
              });
            }
            return;
          }

          const childSnapshot = await getDoc(
            doc(db, "children", childId)
          );

          if (
            !childSnapshot.exists() ||
            childSnapshot.data().parentId !== user.uid
          ) {
            if (isMounted) {
              setAccess({
                loading: false,
                allowed: false,
                role,
                reason: "child-not-owned"
              });
            }
            return;
          }
        }

        if (isMounted) {
          setAccess({
            loading: false,
            allowed: true,
            role,
            reason: ""
          });
        }
      } catch (error) {
        console.error("Route access check failed:", error);

        if (isMounted) {
          setAccess({
            loading: false,
            allowed: false,
            role: null,
            reason: "verification-error"
          });
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [childId, allowedRoleKey, requireChildOwnership]);

  if (access.loading) {
    return <p>Checking your account...</p>;
  }

  if (access.reason === "not-logged-in") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  if (access.reason === "wrong-role") {
    return (
      <Navigate
        to={dashboardRoutes[access.role] || "/login"}
        replace
      />
    );
  }

  if (
    access.reason === "child-not-owned" ||
    access.reason === "child-not-selected"
  ) {
    return <Navigate to="/parent-dashboard" replace />;
  }

  if (access.reason === "account-not-active") {
    return (
      <p>Your account is not active yet. Please contact Little Voices support.</p>
    );
  }

  if (!access.allowed) {
    return (
      <p>We couldn't verify your access. Please return to the login page and try again.</p>
    );
  }

  return children;
}

export default ProtectedRoute;