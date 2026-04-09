import { useQuery } from "@tanstack/react-query";
import { Link, useRouterState, useParams } from "@tanstack/react-router";
import { useRef, useEffect } from "react";

import { patientsQueryOptions } from "@/api/queries/patients";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

interface Crumb {
  label: string;
  to?: string;
}

const PARENT_ROUTES: Record<string, { label: string; to: string }> = {
  "/dashboard": { label: "Dashboard", to: "/dashboard" },
  "/management": { label: "Patients", to: "/management" },
};

function useBreadcrumbs(): Crumb[] {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const params = useParams({ strict: false }) as { patientId?: string };
  const { data: patients } = useQuery(patientsQueryOptions);
  const prevPathRef = useRef(pathname);
  const parentRef = useRef(PARENT_ROUTES["/dashboard"]!);

  // Track which top-level page the user came from
  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;
    const match = Object.entries(PARENT_ROUTES).find(
      ([prefix]) => prev.startsWith(prefix) && !prev.includes("/patient/")
    );
    if (match) {
      parentRef.current = match[1];
    }
  }, [pathname]);

  if (pathname.startsWith("/dashboard/patient/") && params.patientId) {
    const patient = patients?.find((p) => p.id === Number(params.patientId));
    const name = patient ? `${patient.firstName} ${patient.lastName}` : "Patient";
    return [parentRef.current, { label: name }];
  }

  if (pathname.startsWith("/dashboard")) {
    return [{ label: "Dashboard" }];
  }

  if (pathname.startsWith("/management")) {
    return [{ label: "Patients" }];
  }

  if (pathname.startsWith("/simulator")) {
    return [{ label: "Simulator" }];
  }

  return [];
}

export function PageBreadcrumb() {
  const crumbs = useBreadcrumbs();

  // Only render when there's a navigable trail (2+ crumbs)
  if (crumbs.length < 2) return null;

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {crumbs.map((crumb, i) => {
          const isLast = i === crumbs.length - 1;
          return (
            <BreadcrumbItem key={crumb.label}>
              {i > 0 && <BreadcrumbSeparator />}
              {crumb.to && !isLast ? (
                <BreadcrumbLink asChild>
                  <Link to={crumb.to}>{crumb.label}</Link>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
