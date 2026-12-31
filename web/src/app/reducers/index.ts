import { combineReducers, Reducer, UnknownAction } from 'redux'
import auth from './auth'
import main from './main'

type RootState = {
  auth: ReturnType<typeof auth>
  main: ReturnType<typeof main>
}

export default function createRootReducer(): Reducer<
  RootState,
  UnknownAction,
  Partial<RootState>
> {
  return combineReducers({
    auth, // auth status
    main, // reducer for new user setup flag
  })
}
