import { MkStudioDockElement } from '../components/studio-dock/element';
import { MkTrailerElement } from '../components/trailer/element';
import { defineElement } from './base';
import { MkThemePickerElement } from '../components/theme-picker/element';
import { MkDialogElement } from '../components/dialog/element';
import { MkMenuElement } from '../components/menu/element';
import { MkToasterElement } from '../components/toast/element';
import { MkChatBackgroundElement } from '../components/chat-background/element';
import { MkChatElement } from '../components/chat/element';
import { MkNavElement } from '../components/nav/element';
import { MkStepsElement } from '../components/steps/element';
import { MkCursorElement } from '../components/cursor/element';
import { MkIslandElement } from '../components/island/element';
import { MkQuantityElement } from '../components/quantity/element';
import { MkPaginationElement } from '../components/pagination/element';
import { MkHoverCardElement } from '../components/hover-card/element';
import { MkInputOtpElement } from '../components/input-otp/element';
import { MkCalendarElement } from '../components/calendar/element';
import { MkSlotPickerElement } from '../components/slot-picker/element';
import { MkAttachmentElement } from '../components/attachment/element';
import { MkSkeletonElement } from '../components/skeleton/element';
import { MkQuestionnaireElement } from '../components/questionnaire/element';
import { MkCodeBlockElement } from '../components/code-block/element';
import { MkContextMenuElement } from '../components/context-menu/element';
import { MkDrawerElement } from '../components/drawer/element';
import { MkLinkPreviewElement } from '../components/link-preview/element';
import { MkProgressElement } from '../components/progress/element';
import { MkRangeSliderElement } from '../components/range-slider/element';
import { MkChartElement } from '../components/chart/element';
import { MkCreditCardElement } from '../components/credit-card/element';
import { MkCommandSearchElement } from '../components/command-search/element';
import { MkHoldConfirmElement } from '../components/hold-confirm/element';
import { MkImagePreviewElement } from '../components/image-preview/element';
import { MkLikeButtonElement } from '../components/like-button/element';
import { MkNotificationBellElement } from '../components/notification-bell/element';
import { MkPasswordStrengthElement } from '../components/password-strength/element';
import { MkScratchCardElement } from '../components/scratch-card/element';
import { MkStarRatingElement } from '../components/star-rating/element';
import { MkSwipeActionsElement } from '../components/swipe-actions/element';
import { MkColorSliderElement } from '../components/color-slider/element';
import { MkColorAreaElement } from '../components/color-area/element';
import { MkColorFieldElement } from '../components/color-field/element';
import { MkColorPickerElement } from '../components/color-picker/element';
import { MkTimeFieldElement } from '../components/time-field/element';
import { MkRangeCalendarElement } from '../components/range-calendar/element';
import { MkDateRangePickerElement } from '../components/date-range-picker/element';
// new-component:imports (scripts/new-component.mjs inserts above this line)

export { MkElement, SafeHTMLElement, defineElement, type OptionType } from './base';
export { MkThemePickerElement } from '../components/theme-picker/element';
export { MkDialogElement } from '../components/dialog/element';
export { MkMenuElement } from '../components/menu/element';
export { MkToasterElement } from '../components/toast/element';
export { MkChatBackgroundElement } from '../components/chat-background/element';
export { MkChatElement } from '../components/chat/element';
export { MkNavElement } from '../components/nav/element';
export { MkStepsElement } from '../components/steps/element';
export { MkCursorElement } from '../components/cursor/element';
export { toast } from '../components/toast/store';
export { MkIslandElement } from '../components/island/element';
export { MkQuantityElement } from '../components/quantity/element';
export { MkPaginationElement } from '../components/pagination/element';
export { MkHoverCardElement } from '../components/hover-card/element';
export { MkInputOtpElement } from '../components/input-otp/element';
export { MkStudioDockElement, defineStudioDock } from '../components/studio-dock/element';
export { MkTrailerElement, defineTrailer } from '../components/trailer/element';
export { MkCalendarElement } from '../components/calendar/element';
export { MkSlotPickerElement } from '../components/slot-picker/element';
export { MkAttachmentElement } from '../components/attachment/element';
export { MkSkeletonElement } from '../components/skeleton/element';
export { MkQuestionnaireElement } from '../components/questionnaire/element';
export { MkCodeBlockElement } from '../components/code-block/element';
export { MkContextMenuElement } from '../components/context-menu/element';
export { MkDrawerElement } from '../components/drawer/element';
export { MkLinkPreviewElement } from '../components/link-preview/element';
export { MkProgressElement } from '../components/progress/element';
export { MkRangeSliderElement } from '../components/range-slider/element';
export { MkChartElement } from '../components/chart/element';
export { MkCreditCardElement } from '../components/credit-card/element';
export { MkCommandSearchElement } from '../components/command-search/element';
export { MkHoldConfirmElement } from '../components/hold-confirm/element';
export { MkImagePreviewElement } from '../components/image-preview/element';
export { MkLikeButtonElement } from '../components/like-button/element';
export { MkNotificationBellElement } from '../components/notification-bell/element';
export { MkPasswordStrengthElement } from '../components/password-strength/element';
export { MkScratchCardElement } from '../components/scratch-card/element';
export { MkStarRatingElement } from '../components/star-rating/element';
export { MkSwipeActionsElement } from '../components/swipe-actions/element';
export { MkColorSliderElement } from '../components/color-slider/element';
export { MkColorAreaElement } from '../components/color-area/element';
export { MkColorFieldElement } from '../components/color-field/element';
export { MkColorPickerElement } from '../components/color-picker/element';
export { MkTimeFieldElement } from '../components/time-field/element';
export { MkRangeCalendarElement } from '../components/range-calendar/element';
export { MkDateRangePickerElement } from '../components/date-range-picker/element';
// new-component:exports

/** Tag name → element class, for every component. */
export const ELEMENTS = {
  'mk-theme-picker': MkThemePickerElement,
  'mk-dialog': MkDialogElement,
  'mk-menu': MkMenuElement,
  'mk-toaster': MkToasterElement,
  'mk-chat-background': MkChatBackgroundElement,
  'mk-chat': MkChatElement,
  'mk-nav': MkNavElement,
  'mk-steps': MkStepsElement,
  'mk-cursor': MkCursorElement,
  'mk-island': MkIslandElement,
  'mk-quantity': MkQuantityElement,
  'mk-pagination': MkPaginationElement,
  'mk-hover-card': MkHoverCardElement,
  'mk-input-otp': MkInputOtpElement,
  'mk-studio-dock': MkStudioDockElement,
'mk-trailer': MkTrailerElement,
  'mk-calendar': MkCalendarElement,
  'mk-slot-picker': MkSlotPickerElement,
  'mk-attachment': MkAttachmentElement,
  'mk-skeleton': MkSkeletonElement,
  'mk-questionnaire': MkQuestionnaireElement,
  'mk-code-block': MkCodeBlockElement,
  'mk-context-menu': MkContextMenuElement,
  'mk-drawer': MkDrawerElement,
  'mk-link-preview': MkLinkPreviewElement,
  'mk-progress': MkProgressElement,
  'mk-range-slider': MkRangeSliderElement,
  'mk-chart': MkChartElement,
  'mk-credit-card': MkCreditCardElement,
  'mk-command-search': MkCommandSearchElement,
  'mk-hold-confirm': MkHoldConfirmElement,
  'mk-image-preview': MkImagePreviewElement,
  'mk-like-button': MkLikeButtonElement,
  'mk-notification-bell': MkNotificationBellElement,
  'mk-password-strength': MkPasswordStrengthElement,
  'mk-scratch-card': MkScratchCardElement,
  'mk-star-rating': MkStarRatingElement,
  'mk-swipe-actions': MkSwipeActionsElement,
  'mk-color-slider': MkColorSliderElement,
  'mk-color-area': MkColorAreaElement,
  'mk-color-field': MkColorFieldElement,
  'mk-color-picker': MkColorPickerElement,
  'mk-time-field': MkTimeFieldElement,
  'mk-range-calendar': MkRangeCalendarElement,
  'mk-date-range-picker': MkDateRangePickerElement,
  // new-component:entries
} as const;

export type ElementName = keyof typeof ELEMENTS;

/** Register every motion-kit element (or the ones named). Safe to call more than once. */
export function defineElements(names: ElementName[] = Object.keys(ELEMENTS) as ElementName[]) {
  for (const name of names) defineElement(name, ELEMENTS[name]);
}
