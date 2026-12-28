import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

const config = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    rules: {
      // The form inputs and the localStorage/theme setup rely on this pattern
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]

export default config
