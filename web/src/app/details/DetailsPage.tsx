import React, { ReactNode, cloneElement } from 'react'
import {
  Card,
  CardHeader,
  Chip,
  Grid,
  List,
  ListItemButton,
  ListItemText,
  Typography,
} from '../ui'
import { ChevronRight } from '../icons'
import Notices, { Notice } from './Notices'
import Markdown from '../util/Markdown'
import CardActions, { Action } from './CardActions'
import AppLink from '../util/AppLink'
import { useIsWidthDown } from '../util/useWidth'
import { statusBorder } from '../theme/useStatusColors'
import { Label } from '../../schema'

interface DetailsPageProps {
  title: string

  // optional content
  avatar?: React.JSX.Element // placement for an icon or image
  subheader?: string | JSX.Element
  details?: string
  notices?: Array<Notice> | JSX.Element
  labels?: Array<Label>
  links?: Array<Link>
  pageContent?: React.JSX.Element
  primaryActions?: Array<Action | JSX.Element>
  secondaryActions?: Array<Action | JSX.Element>
}

export type LinkStatus = 'ok' | 'warn' | 'err'
type Link = {
  url: string
  label: string
  subText?: string
  status?: LinkStatus | null
}

export default function DetailsPage(p: DetailsPageProps): React.JSX.Element {
  const isMobile = useIsWidthDown('sm')

  const avatar = (): ReactNode => {
    if (!p.avatar) return null
    return cloneElement(p.avatar, {
      style: { width: 56, height: 56 },
    })
  }

  const links = (p.links || []).filter((l) => l)

  // `component={AppLink}` receives `to`, which is not part of the generic
  // `ListItemButtonProps`; widen the element type once so every call site
  // below stays typed.
  const LinkRow = ListItemButton as React.FC<
    React.HTMLAttributes<HTMLElement> & {
      component?: React.ElementType
      to?: string
      newTab?: boolean
    }
  >

  return (
    <Grid container spacing={2}>
      {/* Notices */}
      <Grid item xs={12}>
        {Array.isArray(p.notices) ? <Notices notices={p.notices} /> : p.notices}
      </Grid>

      {/* Header card */}
      <Grid item xs={12} lg={!isMobile && p.links?.length ? 8 : 12}>
        <Card className='flex h-full flex-col'>
          <CardHeader
            title={
              <span data-cy='title' className='text-lg font-semibold'>
                {p.title}
              </span>
            }
            subheader={
              p.subheader === undefined || p.subheader === null ? undefined : (
                <span data-cy='subheader'>{p.subheader}</span>
              )
            }
            avatar={avatar()}
          />

          {p.labels && (
            <div className='flex flex-wrap gap-1 px-4 py-2'>
              {p.labels.map((l) => (
                <Chip key={l.key} label={l.key + ' = ' + l.value} />
              ))}
            </div>
          )}

          {p.details && (
            <div className='px-4 py-2'>
              <Typography
                component='div'
                variant='subtitle1'
                color='textSecondary'
                data-cy='details'
              >
                <Markdown value={p.details} />
              </Typography>
            </div>
          )}

          <div className='grow' />

          {(p.primaryActions?.length || p.secondaryActions?.length) && (
            <div>
              <CardActions
                primaryActions={p.primaryActions}
                secondaryActions={p.secondaryActions}
              />
            </div>
          )}
        </Card>
      </Grid>

      {/* Quick Links */}
      {links.length > 0 && (
        <Grid item xs={12} lg={4}>
          <Card className='flex h-full flex-col'>
            <CardHeader title='Quick Links' />
            <List data-cy='route-links' className='pb-2'>
              {links.map((li, idx) => (
                <li
                  key={idx}
                  className='min-w-0 flex-1'
                  style={{ borderLeft: statusBorder(li.status?.toString()) }}
                >
                  <LinkRow
                    component={AppLink}
                    to={li.url}
                    className={isMobile ? 'text-base font-semibold' : undefined}
                  >
                    <ListItemText primary={li.label} secondary={li.subText} />
                    <ChevronRight aria-hidden className='shrink-0' />
                  </LinkRow>
                </li>
              ))}
            </List>
          </Card>
        </Grid>
      )}

      {/* Primary Page Content */}
      {p.pageContent && (
        <Grid item xs={12} className={isMobile ? 'mb-16' : undefined}>
          {p.pageContent}
        </Grid>
      )}
    </Grid>
  )
}
