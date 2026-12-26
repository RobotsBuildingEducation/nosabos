import { memo } from "react";

/**
 * Custom comparator for InactiveFreezeBoundary.
 *
 * When both previous and next renders are inactive (`isActive === false`),
 * returns `true` so React completely skips reconciling the hidden subtree
 * (blocking parent prop cascades into keep-alive tabs).
 *
 * Transitions (`true -> false` so cleanup effects run, and `false -> true` so
 * the tab immediately displays fresh state) always return `false`.
 */
export function areFreezeBoundaryPropsEqual(prevProps, nextProps) {
  if (!prevProps.isActive && !nextProps.isActive) {
    return true;
  }
  return (
    prevProps.isActive === nextProps.isActive &&
    prevProps.children === nextProps.children
  );
}

function InactiveFreezeBoundaryImpl({ children }) {
  return children;
}

const InactiveFreezeBoundary = memo(
  InactiveFreezeBoundaryImpl,
  areFreezeBoundaryPropsEqual,
);
InactiveFreezeBoundary.displayName = "InactiveFreezeBoundary";

export default InactiveFreezeBoundary;
