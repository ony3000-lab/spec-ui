import { G, parse } from 'react-native-svg'
import { inlineStyles } from 'react-native-svg/css'

// Exercise the real selector adapter, which static Spec UI icons do not load.
test('SVG styles distinguish descendants, direct children and adjacent shapes', () => {
  const svg = parse(
    `<svg viewBox="0 0 10 10">
      <style>
        g .highlight { fill: #007765; }
        g > circle { stroke: #123456; }
        circle + circle { stroke-width: 2; }
      </style>
      <g>
        <circle class="highlight" cx="3" cy="5" r="2"/>
        <circle cx="7" cy="5" r="2"/>
      </g>
    </svg>`,
    inlineStyles,
  )
  const group = svg.children.find((child) => child.type === G)
  const [highlight, plain] = group.props.children
  expect(highlight.props.style).toEqual({ fill: '#007765', stroke: '#123456' })
  expect(plain.props.style).toEqual({ stroke: '#123456', strokeWidth: '2' })
})
