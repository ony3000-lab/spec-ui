module.exports = {
  content: ['./App.jsx'],
  presets: [require('@spec-ui/tailwind/v3')],
  theme: { extend: { spacing: { team: '7px' }, fontFamily: { product: ['App-Face'] } } },
}
