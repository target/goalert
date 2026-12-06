import { test, expect, Page, Locator } from '@playwright/test'
import { dropdownSelect, pageAction, userSessionFile } from './lib'
import Chance from 'chance'

const c = new Chance()

test.describe.configure({ mode: 'parallel' })
test.use({ storageState: userSessionFile })

/**
 * Contact methods are the destinations a user is reached at. Twilio SMS and
 * Twilio voice are the only destination types that can be a contact method
 * (Azure Action Groups and the webhook destination are escalation-policy
 * targets only), and both require verification, so creating one opens the
 * verify dialog straight away.
 *
 * The verification code is not visible to the test -- there is no mailpit any
 * more -- so the dialog is exercised by cancelling it here, and driven through
 * a real verification from the row's action menu.
 *
 * Both tests run at each configured viewport (`chromium-wide` and
 * `chromium-mobile`): "Create Method" is only rendered on wide screens, and
 * `pageAction` covers both.
 */

// "+1" followed by ten digits: parses as a valid number without a region.
const phoneNumber = (): string => '+1' + c.phone({ formatted: false })

/** Open the create dialog and pick a destination type. */
async function openCreateDialog(page: Page, typeName: string): Promise<void> {
  await pageAction(page, 'Create Contact Method', 'Create Method')
  await dropdownSelect(page, 'Destination Type', typeName)
}

/** The list item for the contact method named `name`. */
function cmRow(page: Page, name: string): Locator {
  return page.locator('[data-cy=contact-methods] li', { hasText: name })
}

/** The list item for the notification rule whose text contains `text`. */
function ruleRow(page: Page, text: string): Locator {
  return page.locator('[data-cy=notification-rules] li', { hasText: text })
}

/** Open a contact method's "Other Actions" menu and run one of its actions. */
async function cmAction(
  page: Page,
  name: string,
  action: 'Edit' | 'Delete' | 'Send Test' | 'Reactivate',
): Promise<void> {
  await cmRow(page, name).getByRole('button', { name: 'Other Actions' }).click()
  await page.getByRole('menuitem', { name: action }).click()
}

/** Delete the notification rule matching `text`, confirming the dialog. */
async function deleteRule(page: Page, text: string): Promise<void> {
  await ruleRow(page, text)
    .getByRole('button', { name: 'Delete notification rule' })
    .click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.locator('[role=dialog]')).toBeHidden()
}

test('create, verify, edit and delete an SMS contact method', async ({
  page,
}) => {
  const name = 'pw-sms ' + c.name()
  const phone = phoneNumber()

  await page.goto('./profile')

  await openCreateDialog(page, 'Text Message (SMS)')

  // the notification disclaimer set up for the integration tests is shown
  await expect(
    page.locator('[role=dialog] span', { hasText: 'test-disclaimer-text' }),
  ).toBeVisible()

  await page.fill('input[name=name]', name)
  await page.fill('input[name=phone_number]', phone)
  await page.click('[role=dialog] button[type=submit]')

  // an SMS contact method must be verified before it can be used
  const verifyDialog = page.locator('[role=dialog]', {
    hasText: 'Verify Contact Method',
  })
  await expect(verifyDialog).toBeVisible()

  // the SMS-only hint about the sender number (SMS branch of the dialog)
  await expect(
    verifyDialog.locator('span', { hasText: 'If you do not receive a code' }),
  ).toBeVisible()

  await expect(verifyDialog.locator('input[name=code]')).toBeVisible()
  await verifyDialog.getByRole('button', { name: 'Resend Code' }).click()

  // the code itself is not readable here, so back out and verify from the
  // row's action menu instead
  await verifyDialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.locator('[role=dialog]')).toBeHidden()

  // it is listed, with its type and destination
  const row = cmRow(page, name)
  await expect(row).toBeVisible()
  await expect(row).toContainText('(Text Message (SMS))')
  await expect(row).toContainText(phone)

  // verify it
  await cmAction(page, name, 'Send Test')
  await expect(verifyDialog).toBeVisible()
  await verifyDialog.fill('input[name=code]', '1234')
  await verifyDialog.locator('button[type=submit]').click()
  await expect(page.locator('[role=dialog]')).toBeHidden()

  // edit it: rename it and turn status updates on
  const updatedName = 'updated ' + c.name()
  await cmAction(page, name, 'Edit')
  await page.fill('input[name=name]', updatedName)
  await page.click('input[name=enableStatusUpdates]')
  await page.click('[role=dialog] button[type=submit]')
  await expect(page.locator('[role=dialog]')).toBeHidden()

  // reopen it: both took effect, and the type cannot be changed after create
  await cmAction(page, updatedName, 'Edit')
  await expect(page.locator('input[name=name]')).toHaveValue(updatedName)
  await expect(page.locator('input[name=enableStatusUpdates]')).toBeChecked()
  await expect(page.locator('select[name=dest\\.type]')).toBeDisabled()
  await page.click('[role=dialog] button[type=submit]')
  await expect(page.locator('[role=dialog]')).toBeHidden()

  // delete it: the row goes, along with its notification rule
  await cmAction(page, updatedName, 'Delete')
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.locator('[role=dialog]')).toBeHidden()
  await expect(cmRow(page, updatedName)).toBeHidden()
})

test('create a voice contact method and notification rules for it', async ({
  page,
}) => {
  const name = 'pw-voice ' + c.name()
  const phone = phoneNumber()

  await page.goto('./profile')

  await openCreateDialog(page, 'Voice Call')
  await page.fill('input[name=name]', name)
  await page.fill('input[name=phone_number]', phone)
  await page.click('[role=dialog] button[type=submit]')
  await expect(
    page.locator('[role=dialog]', { hasText: 'Verify Contact Method' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.locator('[role=dialog]')).toBeHidden()

  const row = cmRow(page, name)
  await expect(row).toBeVisible()
  await expect(row).toContainText('(Voice Call)')

  // creating a contact method also creates an immediate rule for it
  const immediate = `Immediately notify me via Voice Call at ${phone}`
  await expect(ruleRow(page, immediate)).toBeVisible()

  // add a second, delayed one
  await pageAction(page, 'Add Notification Rule', 'Add Rule')
  await dropdownSelect(page, 'Contact Method', name)
  await page.fill('input[name=delayMinutes]', '5')
  await page.click('[role=dialog] button[type=submit]')
  await expect(page.locator('[role=dialog]')).toBeHidden()

  await expect(
    ruleRow(page, `After 5 minutes notify me via Voice Call`),
  ).toBeVisible()

  // leave the profile with no rules and no contact method behind
  await deleteRule(page, immediate)
  await deleteRule(page, 'After 5 minutes')
  await expect(ruleRow(page, 'notify me via Voice Call')).toBeHidden()

  await cmAction(page, name, 'Delete')
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.locator('[role=dialog]')).toBeHidden()
  await expect(cmRow(page, name)).toBeHidden()
})
