// Resolve directions by H/V coordinates rather than sequence order.
export function createGridNavigator(frames) {
  const views = frames.map(path => {
    const match = path.match(/H(\d+)-V(\d+)\./)
    return match ? { h: Number(match[1]), v: Number(match[2]) } : null
  })
  const indices = new Map(views.flatMap((view, index) => view ? [[`${view.h}:${view.v}`, index]] : []))
  return (index, horizontal, vertical) => {
    const view = views[index]
    if (!view) return index
    return indices.get(`${view.h + horizontal}:${view.v + vertical}`) ?? index
  }
}
