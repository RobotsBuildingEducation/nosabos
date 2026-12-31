import { useId } from "react";
import {
  Box, Button, HStack, Menu, MenuButton, MenuList, MenuOptionGroup, Portal, Text,
} from "@chakra-ui/react";
import { MenuItemOption } from "../paperIcons/chakra";
import { ChevronDownIcon } from "../paperIcons/shared";

export default function SupportLanguageMenu({
  options, value, onChange, onTriggerClick, labelId, menuLabel, portalRef,
}) {
  const selectedLabelId = useId();
  const selected = options.find((option) => option.value === value) || options[0];

  const list = (
    <MenuList
      aria-labelledby={labelId}
      borderColor="gray.700"
      bg="gray.900"
      maxH={portalRef ? "min(300px, 50dvh)" : "300px"}
      overflowY="auto"
      sx={{
        "&::-webkit-scrollbar": { width: "8px" },
        "&::-webkit-scrollbar-track": { bg: "gray.800", borderRadius: "4px" },
        "&::-webkit-scrollbar-thumb": { bg: "gray.600", borderRadius: "4px" },
        "&::-webkit-scrollbar-thumb:hover": { bg: "var(--app-gray-500-surface)" },
      }}
    >
      {menuLabel && (
        <Box px={3} pt={2} pb={1} fontSize="xs" fontWeight="semibold" color="gray.400">
          {menuLabel}
        </Box>
      )}
      <MenuOptionGroup type="radio" value={value} onChange={onChange}>
        {options.map(({ value: optionValue, flag, label }) => (
          <MenuItemOption key={optionValue} value={optionValue} padding={5} pl={1}>
            <HStack spacing={2}>
              {flag}
              <Text as="span">{label}</Text>
            </HStack>
          </MenuItemOption>
        ))}
      </MenuOptionGroup>
    </MenuList>
  );

  return (
    <Menu autoSelect={false} isLazy>
      <MenuButton
        as={Button}
        aria-labelledby={labelId ? `${labelId} ${selectedLabelId}` : undefined}
        rightIcon={<ChevronDownIcon />}
        variant="outline"
        size="sm"
        borderColor="gray.700"
        bg="gray.800"
        _hover={{ bg: "gray.750" }}
        _active={{ bg: "gray.750" }}
        w="100%"
        textAlign="start"
        padding={5}
        onClick={onTriggerClick}
      >
        <HStack spacing={2}>
          {selected.renderFlag()}
          <Text as="span" id={selectedLabelId}>{selected.label}</Text>
        </HStack>
      </MenuButton>
      {portalRef ? <Portal containerRef={portalRef}>{list}</Portal> : list}
    </Menu>
  );
}
