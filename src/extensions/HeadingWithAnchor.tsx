import { Heading } from '@tiptap/extension-heading'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper, NodeViewContent } from '@tiptap/react'
import { Link } from 'lucide-react'
import { createElement } from 'react'

// Custom Heading component with anchor link
function HeadingComponent(props: any) {
  const { node } = props
  const level = node.attrs.level
  const Tag = `h${level}`

  // Generate ID from heading text
  const generateId = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
  }

  // Get text content from node
  const getText = () => {
    let text = ''
    node.content.forEach((child: any) => {
      if (child.text) {
        text += child.text
      }
    })
    return text
  }

  const headingText = getText()
  const headingId = generateId(headingText)

  const handleAnchorClick = (e: React.MouseEvent) => {
    e.preventDefault()
    // Copy link to clipboard
    const url = `${window.location.origin}${window.location.pathname}#${headingId}`
    navigator.clipboard.writeText(url)

    // Update URL without scrolling
    window.history.pushState(null, '', `#${headingId}`)
  }

  return (
    <NodeViewWrapper>
      {createElement(
        Tag,
        { id: headingId, style: { position: 'relative' } },
        <>
          <a
            href={`#${headingId}`}
            className="heading-anchor"
            onClick={handleAnchorClick}
            title="Copy link to heading"
            aria-label="Copy link to heading"
          >
            <Link size={16} />
          </a>
          <NodeViewContent />
        </>
      )}
    </NodeViewWrapper>
  )
}

// Extend the Heading extension
export const HeadingWithAnchor = Heading.extend({
  addNodeView() {
    return ReactNodeViewRenderer(HeadingComponent)
  },
})
