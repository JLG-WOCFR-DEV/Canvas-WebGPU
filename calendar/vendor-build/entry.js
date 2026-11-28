// Point d'entrée du lot UI SDK inliné dans canvas-gpu-calendar.html : seuls les comportements utilisés.
import "@ui-sdk/web/dialog";
import "@ui-sdk/web/command";
import "@ui-sdk/web/popover";
import "@ui-sdk/web/alert-dialog";
import "@ui-sdk/web/toast";
import "@ui-sdk/web/tooltip";
import { createParts, toast, createToaster } from "@ui-sdk/web";
import { definePrimitive, createRovingFocus, announce, prepareAnnouncements, formatShortcut, ariaKeyshortcuts, matchesShortcut } from "@ui-sdk/core";
import { stepFromKey, stepBy } from "@ui-sdk/core/number";
globalThis.UISDK = { createParts, toast, createToaster, definePrimitive, createRovingFocus, announce, prepareAnnouncements, formatShortcut, ariaKeyshortcuts, matchesShortcut, stepFromKey, stepBy };
