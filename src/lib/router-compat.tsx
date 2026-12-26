"use client";

import {
  forwardRef,
  useCallback,
  useMemo,
  type ComponentProps,
  type ReactNode,
} from "react";
import NextLink from "next/link";
import {
  useParams as useNextParams,
  usePathname,
  useRouter,
  useSearchParams as useNextSearchParams,
} from "next/navigation";

const NAV_STATE_STORAGE_KEY = "snidel-nav-state-v1";

function writeNavState(pathname: string, state: unknown) {
  if (typeof window === "undefined") return;
  try {
    if (state === undefined) {
      window.sessionStorage.removeItem(NAV_STATE_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(
        NAV_STATE_STORAGE_KEY,
        JSON.stringify({ pathname, state }),
      );
    }
  } catch {
    // ignore storage quota errors
  }
}

function readNavState(pathname: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(NAV_STATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { pathname?: string; state?: unknown };
    if (parsed.pathname === pathname) {
      return parsed.state ?? null;
    }
    return null;
  } catch {
    return null;
  }
}

export interface CompatLinkProps
  extends Omit<ComponentProps<typeof NextLink>, "href"> {
  to: string;
  state?: unknown;
  children?: ReactNode;
}

export const Link = forwardRef<HTMLAnchorElement, CompatLinkProps>(function Link(
  { to, state, onClick, children, ...rest },
  ref,
) {
  return (
    <NextLink
      ref={ref}
      href={to}
      onClick={(event) => {
        if (state !== undefined) {
          const targetPath = to.split("?")[0]?.split("#")[0] ?? to;
          writeNavState(targetPath, state);
        }
        onClick?.(event);
      }}
      {...rest}
    >
      {children}
    </NextLink>
  );
});

export interface CompatNavLinkProps
  extends Omit<CompatLinkProps, "className" | "children"> {
  end?: boolean;
  className?: string | ((args: { isActive: boolean }) => string);
  children?: ReactNode | ((args: { isActive: boolean }) => ReactNode);
}

export const NavLink = forwardRef<HTMLAnchorElement, CompatNavLinkProps>(
  function NavLink({ to, end = false, className, children, ...rest }, ref) {
    const pathname = usePathname() ?? "/";
    const targetPath = to.split("?")[0]?.split("#")[0] ?? to;
    const isActive = end
      ? pathname === targetPath
      : pathname === targetPath ||
        (targetPath !== "/" && pathname.startsWith(`${targetPath}/`));

    const resolvedClass =
      typeof className === "function" ? className({ isActive }) : className;
    const resolvedChildren =
      typeof children === "function" ? children({ isActive }) : children;

    return (
      <Link
        ref={ref}
        to={to}
        className={resolvedClass}
        aria-current={isActive ? "page" : undefined}
        {...rest}
      >
        {resolvedChildren}
      </Link>
    );
  },
);

export interface NavigateOptions {
  replace?: boolean;
  state?: unknown;
}

export function useNavigate() {
  const router = useRouter();
  return useCallback(
    (to: string | number, options?: NavigateOptions) => {
      if (typeof to === "number") {
        if (to < 0) router.back();
        else router.forward();
        return;
      }
      if (options?.state !== undefined) {
        const targetPath = to.split("?")[0]?.split("#")[0] ?? to;
        writeNavState(targetPath, options.state);
      } else {
        writeNavState("", undefined);
      }
      if (options?.replace) {
        router.replace(to);
      } else {
        router.push(to);
      }
    },
    [router],
  );
}

export function useParams<
  T extends Record<string, string | undefined> = Record<string, string | undefined>,
>(): T {
  const raw = useNextParams();
  return useMemo(() => {
    const normalized: Record<string, string | undefined> = {};
    if (raw) {
      for (const [key, value] of Object.entries(raw)) {
        normalized[key] = Array.isArray(value) ? value[0] : value;
      }
    }
    return normalized as T;
  }, [raw]);
}

type SearchParamsInit =
  | URLSearchParams
  | string
  | Record<string, string | string[]>
  | ((prev: URLSearchParams) => URLSearchParams);

export function useSearchParams(): [
  URLSearchParams,
  (nextInit: SearchParamsInit, options?: { replace?: boolean }) => void,
] {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const nextSearchParams = useNextSearchParams();

  const current = useMemo(
    () => new URLSearchParams(nextSearchParams?.toString() ?? ""),
    [nextSearchParams],
  );

  const setSearchParams = useCallback(
    (nextInit: SearchParamsInit, options?: { replace?: boolean }) => {
      let nextParams: URLSearchParams;
      if (typeof nextInit === "function") {
        nextParams = nextInit(new URLSearchParams(current.toString()));
      } else if (nextInit instanceof URLSearchParams) {
        nextParams = nextInit;
      } else if (typeof nextInit === "string") {
        nextParams = new URLSearchParams(nextInit);
      } else {
        nextParams = new URLSearchParams();
        for (const [k, v] of Object.entries(nextInit)) {
          if (Array.isArray(v)) {
            v.forEach((item) => nextParams.append(k, item));
          } else {
            nextParams.set(k, v);
          }
        }
      }
      const qs = nextParams.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
      if (options?.replace) {
        router.replace(target);
      } else {
        router.push(target);
      }
    },
    [current, pathname, router],
  );

  return [current, setSearchParams];
}

export interface CompatLocation {
  pathname: string;
  search: string;
  hash: string;
  state: unknown;
  key: string;
}

export function useLocation(): CompatLocation {
  const pathname = usePathname() ?? "/";
  const searchParams = useNextSearchParams();
  const searchString = searchParams?.toString() ?? "";

  return useMemo(
    () => ({
      pathname,
      search: searchString ? `?${searchString}` : "",
      hash: typeof window !== "undefined" ? window.location.hash : "",
      state: readNavState(pathname),
      key: `${pathname}?${searchString}`,
    }),
    [pathname, searchString],
  );
}
