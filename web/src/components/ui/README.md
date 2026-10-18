# Shared components

Built once, styled through tokens only (../../styles/tokens.css). Radix
primitives supply focus and keyboard behavior where named.

| Component | File | States covered |
|---|---|---|
| Button (primary, secondary, quiet, danger; md, sm) | Button.tsx | default, hover, focus-visible ring, active, disabled, loading (aria-busy, same verb); `buttonClass` gives a router link the same look when its job is to go somewhere |
| Text field with label, hint and error | Field.tsx | default, hover, focus-visible, disabled, error (aria-invalid, aria-describedby) |
| Text area with label, hint and error | Field.tsx (TextArea) | default, hover, focus-visible, disabled, error; resizes vertically |
| Checkbox with label and second line | Checkbox.tsx | unchecked, checked, hover, focus-visible, disabled, invalid (aria-invalid, tinted row) |
| Select (Radix) | Select.tsx | default, hover, focus-visible, open, highlighted, checked, disabled, error |
| Menu (Radix dropdown) | Menu.tsx | closed, open, highlighted item, disabled item; non-modal and rendered in place (no portal), so the page stays in the accessibility tree and the open menu stays in its trigger's landmark; Escape returns focus to the trigger |
| Tooltip (Radix) | Tooltip.tsx | hover and focus open after 300 ms |
| Tabs (Radix) | Tabs.tsx | default, hover, active, focus-visible; a filter tab list wraps its results in TabBody so each tab controls a real panel |
| Table, Th, Td, Tr | Table.tsx | numeric alignment, interactive row hover, screen-reader caption |
| Dialog (Radix) | Dialog.tsx | open with overlay, focus trapped, Escape closes; focus returns to the control that opened it, or to the page content (#main) when that control is gone after the write |
| Toast (Radix) | Toast.tsx | enter, auto dismiss after 6 s, swipe dismiss |
| Empty state | EmptyState.tsx | title, next-step body, optional action |
| Badge | Badge.tsx | the one exception badge per row (restricted, overdue) |
| Problem notice and loading line | Notice.tsx | problem copy (or a screen's own copy) plus server reason and an optional fix and action (role alert); loading (role status) |
| Money and date | Money.tsx | PHP centavos, Asia/Manila calendar days |
| Panel | Panel.tsx | with or without a title bar; border, no shadow |
| Row list | RowList.tsx | a table's rows on a phone: first column as the title, the rest as labelled lines |

Motion: menus, selects, tooltips and dialogs open with a 140 ms opacity and
4px move; toasts fade in over 160 ms; everything is off under
prefers-reduced-motion.
