# CircularSelect Component

A physics-based 3D circular selection wheel with infinite scrolling, auto-scroll, and snap animations. Built with **React**, **GSAP**, and **Draggable**.

![Circular Select Demo](./demo.gif)

## Features
- ♾️ **Infinite Loop**: Seamlessly scrolls through items forever.
- 📐 **Correct 3D Geometry**: Text rotates perpendicular to the curve.
- 🖱️ **Draggable & Wheel**: Supports touch, mouse drag, and scroll wheel.
- ⚡ **Physics-Based**: Inertia throwing and proportional snapping duration.
- 🚄 **Auto-Scroll**: Smooth background scrolling when idle.
- 🎨 **Fully Customizable**: Radius, perspective, colors, and friction are adjustable.

## Installation

1. **Install Dependencies**:
   ```bash
   npm install gsap @gsap/react
   # or
   pnpm add gsap @gsap/react
   ```

2. **Copy the Component**:
   Copy `CircularSelect.tsx` (or `.jsx`) into your components folder.

## Usage

```tsx
import CircularSelect from './CircularSelect';

const myList = ["Item 1", "Item 2", "Item 3", "Item 4"];

export default function App() {
  return (
    <div style={{ height: "600px", width: "100%", overflow: "hidden" }}>
        <CircularSelect 
            items={myList}
            wheelRadius={350}      // Radius of the circle
            itemHeight={40}        // Height of each item
            perspective={1000}     // 3D Perspective depth
            activeColor="#000000"  // Color of the active indicator
            autoScrollSpeed={0.5}  // Speed of auto-scroll (px/frame)
            snapDuration={0.8}     // Duration of snap animation
        />
    </div>
  );
}
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `items` | `string[]` | **Required** | Array of strings to display in the wheel. |
| `wheelRadius` | `number` | `800` | The radius of the 3D cylinder. Smaller = tighter curve. |
| `itemHeight` | `number` | `50` | Height (in px) of each individual item. |
| `perspective` | `number` | `1000` | CSS perspective value. Higher = flatter, Lower = more extreme 3D. |
| `activeColor` | `string` | `"#3b82f6"` | Color of the active indicator dot. |
| `curvePadding` | `number` | `0` | Extra left padding to push text away from the curve center. |
| `focusTightness`| `number` | `8` | Controls the "pop" animation width. Lower = wider area pops. |
| `snapDuration` | `number` | `0.5` | Duration (seconds) of the snap-to-item animation. |
| `inertiaResistance` | `number` | `3000` | Resistance to dragging (higher = stops faster). |
| `autoScrollSpeed` | `number` | `0` | Auto-scroll speed in pixels per frame (approx 60fps). 0 to disable. |
| `onSelect` | `(item: string) => void` | `undefined` | Callback fired when the active item changes. |

## License
MIT
