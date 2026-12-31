import { AUTH_LOGOUT } from '../actions/auth'
import { UnknownAction } from 'redux'

const initialState = (): { valid: boolean } => ({
  valid: true,
})

export default function authReducer(
  state = initialState(),
  action: UnknownAction,
): { valid: boolean } {
  switch (action.type) {
    case AUTH_LOGOUT:
      return { ...state, valid: false }
  }

  return state
}
