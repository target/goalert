import { sortBy } from 'lodash'

type NotificationRuleInfo = {
  type: string
  name: string
  formattedValue: string
}

export function formatNotificationRule(
  delayMinutes: number,
  info?: NotificationRuleInfo | null,
): string {
  const delayStr = delayMinutes
    ? `After ${delayMinutes} minute${delayMinutes === 1 ? '' : 's'}`
    : 'Immediately'

  if (!info) {
    return `${delayStr} notify me via PRIVATE`
  }
  const { type, name, formattedValue } = info

  return `${delayStr} notify me via ${type} at ${formattedValue} (${name})`
}

export function sortNotificationRules<T>(nr: readonly T[]): T[] {
  return sortBy(nr, [
    'delayMinutes',
    'contactMethod.name',
    'contactMethod.type',
  ])
}

export function sortContactMethods<T>(cm: readonly T[]): T[] {
  return sortBy(cm, ['name', 'type'])
}
