import { createElement, forwardRef, useMemo } from "react";
import {
  AccordionIcon as UsualAccordionIcon, AlertIcon as UsualAlertIcon, MenuItemOption as UsualMenuItemOption,
  ModalCloseButton as UsualCloseButton, useAlertContext, useToast as useUsualToast,
} from "@chakra-ui/react";
import { atHome } from "./engine";
import { Check, ChevronDown, Cross, Info } from "./strokes";
import { Alert, AlertRound, Done } from "./things";

// The icons Chakra draws by itself, on close buttons, accordions, ticked menu
// items, notices and toasts. Paper where atHome() says so, Chakra's own
// everywhere else.
export const ModalCloseButton = forwardRef(function ModalCloseButton({ children, ...rest }, ref) {
  return createElement(UsualCloseButton, { ...rest, ref }, children ?? (atHome() ? createElement(Cross, { size: "1.15em" }) : undefined));
});
export const DrawerCloseButton = ModalCloseButton;

export function AccordionIcon(props) {
  return createElement(UsualAccordionIcon, { ...(atHome() && { as: ChevronDown }), ...props });
}

export const MenuItemOption = forwardRef(function MenuItemOption(props, ref) {
  return createElement(UsualMenuItemOption, { ...(atHome() && { icon: createElement(Check, { size: "1em" }) }), ...props, ref });
});
// Chakra's menu finds its options by this name
MenuItemOption.id = "MenuItemOption";

const NOTICES = { success: Done, error: AlertRound, warning: Alert, info: Info };
const notice = (status) => (atHome() && NOTICES[status] ? createElement(NOTICES[status], { size: "100%" }) : undefined);
export function AlertIcon(props) {
  const { status } = useAlertContext();
  return createElement(UsualAlertIcon, props, props.children ?? notice(status));
}

export function useToast(defaults) {
  const base = useUsualToast(defaults);
  return useMemo(() => {
    const dress = (options) => ({ icon: notice(options?.status ?? defaults?.status), ...options });
    return Object.assign((options) => base(dress(options)), base, { update: (id, options) => base.update(id, dress(options)) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base]);
}
