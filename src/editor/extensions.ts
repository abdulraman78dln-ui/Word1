import { Extension, Mark, Node, mergeAttributes } from '@tiptap/core';
import Image from '@tiptap/extension-image';
import Paragraph from '@tiptap/extension-paragraph';
import TextStyle from '@tiptap/extension-text-style';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    fontSize: {
      setFontSize: (fontSize: string) => ReturnType;
      unsetFontSize: () => ReturnType;
    };
    paragraphFormat: {
      setLineHeight: (lineHeight: string) => ReturnType;
      setParagraphSpacing: (before: string, after: string) => ReturnType;
      setIndentLevel: (delta: number) => ReturnType;
      setParagraphBorder: (border: string) => ReturnType;
      setParagraphShading: (backgroundColor: string) => ReturnType;
      setParagraphStyleClass: (styleClass: string) => ReturnType;
    };
    pageBreak: {
      insertPageBreak: () => ReturnType;
    };
    textBox: {
      insertTextBox: (text?: string) => ReturnType;
    };
    shape: {
      insertShape: (shapeType: 'rectangle' | 'rounded' | 'circle' | 'banner' | 'arrow', fill?: string, label?: string) => ReturnType;
    };
    commentMark: {
      setComment: (commentId: string) => ReturnType;
      unsetComment: (commentId: string) => ReturnType;
    };
    trackChanges: {
      setTrackInsert: () => ReturnType;
      setTrackDelete: () => ReturnType;
      acceptAllTrackedChanges: () => ReturnType;
      rejectAllTrackedChanges: () => ReturnType;
    };
  }
}

export const FontSize = Extension.create({
  name: 'fontSize',
  addOptions() {
    return {
      types: ['textStyle'],
    };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => element.style.fontSize || null,
            renderHTML: (attributes) => {
              if (!attributes.fontSize) return {};
              return { style: `font-size: ${attributes.fontSize}` };
            },
          },
        },
      },
    ];
  },
  addCommands() {
    return {
      setFontSize:
        (fontSize: string) =>
        ({ chain }) => {
          return chain().setMark('textStyle', { fontSize }).run();
        },
      unsetFontSize:
        () =>
        ({ chain }) => {
          return chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run();
        },
    };
  },
});

export const CustomParagraph = Paragraph.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      lineHeight: {
        default: null,
        parseHTML: (el) => el.style.lineHeight || null,
        renderHTML: (attrs) => (attrs.lineHeight ? { style: `line-height: ${attrs.lineHeight}` } : {}),
      },
      marginTop: {
        default: null,
        parseHTML: (el) => el.style.marginTop || null,
        renderHTML: (attrs) => (attrs.marginTop ? { style: `margin-top: ${attrs.marginTop}` } : {}),
      },
      marginBottom: {
        default: null,
        parseHTML: (el) => el.style.marginBottom || null,
        renderHTML: (attrs) => (attrs.marginBottom ? { style: `margin-bottom: ${attrs.marginBottom}` } : {}),
      },
      indent: {
        default: 0,
        parseHTML: (el) => {
          const ml = parseInt(el.style.marginLeft || '0', 10);
          return Number.isFinite(ml) ? Math.round(ml / 24) : 0;
        },
        renderHTML: (attrs) => {
          if (!attrs.indent || attrs.indent <= 0) return {};
          return { style: `margin-left: ${attrs.indent * 24}px` };
        },
      },
      border: {
        default: null,
        parseHTML: (el) => el.style.border || null,
        renderHTML: (attrs) =>
          attrs.border ? { style: `border: ${attrs.border}; padding: 6px 10px; border-radius: 4px` } : {},
      },
      shading: {
        default: null,
        parseHTML: (el) => el.style.backgroundColor || null,
        renderHTML: (attrs) =>
          attrs.shading ? { style: `background-color: ${attrs.shading}; padding: 4px 8px; border-radius: 4px` } : {},
      },
      styleClass: {
        default: null,
        parseHTML: (el) => el.getAttribute('class') || null,
        renderHTML: (attrs) => (attrs.styleClass ? { class: attrs.styleClass } : {}),
      },
    };
  },
  addCommands() {
    return {
      ...this.parent?.(),
      setLineHeight:
        (lineHeight: string) =>
        ({ commands }) =>
          commands.updateAttributes('paragraph', { lineHeight }),
      setParagraphSpacing:
        (marginTop: string, marginBottom: string) =>
        ({ commands }) =>
          commands.updateAttributes('paragraph', { marginTop, marginBottom }),
      setIndentLevel:
        (delta: number) =>
        ({ editor, commands }) => {
          const current = (editor.getAttributes('paragraph').indent as number) || 0;
          const next = Math.max(0, Math.min(8, current + delta));
          return commands.updateAttributes('paragraph', { indent: next });
        },
      setParagraphBorder:
        (border: string) =>
        ({ commands }) =>
          commands.updateAttributes('paragraph', { border: border || null }),
      setParagraphShading:
        (shading: string) =>
        ({ commands }) =>
          commands.updateAttributes('paragraph', { shading: shading || null }),
      setParagraphStyleClass:
        (styleClass: string) =>
        ({ commands }) =>
          commands.updateAttributes('paragraph', { styleClass: styleClass || null }),
    };
  },
});

export const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  parseHTML() {
    return [{ tag: 'div.iw-page-break' }, { tag: 'div[data-page-break]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        class: 'iw-page-break',
        'data-page-break': 'true',
        contenteditable: 'false',
      }),
      'Page Break',
    ];
  },
  addCommands() {
    return {
      insertPageBreak:
        () =>
        ({ chain }) => {
          return chain().insertContent({ type: this.name }).insertContent('<p></p>').run();
        },
    };
  },
});

export const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: '60%',
        parseHTML: (el) => el.getAttribute('width') || el.style.width || '60%',
        renderHTML: (attrs) => ({
          width: attrs.width,
          style: `width: ${attrs.width}; max-width: 100%; height: auto; border-radius: 4px;`,
        }),
      },
    };
  },
});

export const TextBoxNode = Node.create({
  name: 'textBox',
  group: 'block',
  content: 'block+',
  defining: true,
  parseHTML() {
    return [{ tag: 'div.iw-textbox-node' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { class: 'iw-textbox-node' }), 0];
  },
  addCommands() {
    return {
      insertTextBox:
        (text = 'Editable text box — click inside to type or format content.') =>
        ({ chain }) => {
          return chain()
            .insertContent({
              type: this.name,
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text }],
                },
              ],
            })
            .run();
        },
    };
  },
});

export const ShapeNode = Node.create({
  name: 'shapeBlock',
  group: 'block',
  atom: true,
  addAttributes() {
    return {
      shapeType: { default: 'rectangle' },
      fill: { default: '#2563EB' },
      label: { default: 'Shape Callout' },
    };
  },
  parseHTML() {
    return [{ tag: 'div.iw-shape-node' }];
  },
  renderHTML({ HTMLAttributes, node }) {
    const shapeType = String(node.attrs.shapeType || 'rectangle');
    const fill = String(node.attrs.fill || '#2563EB');
    const label = String(node.attrs.label || 'Diagram Element');
    const textColor = shapeType === 'banner' ? '#FFFFFF' : '#0F172A';

    let shapeEl: unknown[];
    if (shapeType === 'rounded') {
      shapeEl = ['rect', { x: '8', y: '8', width: '284', height: '74', rx: '20', fill, 'fill-opacity': '0.14', stroke: fill, 'stroke-width': '2.5' }];
    } else if (shapeType === 'circle') {
      shapeEl = ['circle', { cx: '150', cy: '45', r: '38', fill, 'fill-opacity': '0.16', stroke: fill, 'stroke-width': '2.5' }];
    } else if (shapeType === 'arrow') {
      shapeEl = ['polygon', { points: '10,25 220,25 220,10 290,45 220,80 220,65 10,65', fill, 'fill-opacity': '0.16', stroke: fill, 'stroke-width': '2.5' }];
    } else if (shapeType === 'banner') {
      shapeEl = ['rect', { x: '4', y: '20', width: '292', height: '50', rx: '8', fill }];
    } else {
      shapeEl = ['rect', { x: '8', y: '8', width: '284', height: '74', rx: '4', fill, 'fill-opacity': '0.14', stroke: fill, 'stroke-width': '2.5' }];
    }

    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        class: 'iw-shape-node',
        'data-shape': shapeType,
        contenteditable: 'false',
      }),
      [
        'svg',
        { viewBox: '0 0 300 90', width: '300', height: '90' },
        shapeEl,
        [
          'text',
          {
            x: '150',
            y: '48',
            'text-anchor': 'middle',
            'dominant-baseline': 'middle',
            fill: textColor,
            'font-size': '14',
            'font-weight': '600',
          },
          label,
        ],
      ],
    ] as unknown as readonly [string, ...unknown[]];
  },
  addCommands() {
    return {
      insertShape:
        (shapeType, fill = '#2563EB', label = 'Diagram Element') =>
        ({ chain }) => {
          return chain()
            .insertContent({
              type: this.name,
              attrs: { shapeType, fill, label },
            })
            .insertContent('<p></p>')
            .run();
        },
    };
  },
});

export const CommentMark = Mark.create({
  name: 'commentMark',
  addAttributes() {
    return {
      commentId: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-comment-id'),
        renderHTML: (attrs) => (attrs.commentId ? { 'data-comment-id': attrs.commentId, class: 'iw-comment-mark' } : {}),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'span.iw-comment-mark' }, { tag: 'span[data-comment-id]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { class: 'iw-comment-mark' }), 0];
  },
  addCommands() {
    return {
      setComment:
        (commentId: string) =>
        ({ commands }) =>
          commands.setMark(this.name, { commentId }),
      unsetComment:
        () =>
        ({ commands }) =>
          commands.unsetMark(this.name),
    };
  },
});

export const TrackInsertMark = Mark.create({
  name: 'trackInsert',
  parseHTML() {
    return [{ tag: 'ins.iw-track-insert' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['ins', mergeAttributes(HTMLAttributes, { class: 'iw-track-insert' }), 0];
  },
});

export const TrackDeleteMark = Mark.create({
  name: 'trackDelete',
  parseHTML() {
    return [{ tag: 'del.iw-track-delete' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['del', mergeAttributes(HTMLAttributes, { class: 'iw-track-delete' }), 0];
  },
});

export const ClearTextStyleHelper = TextStyle;
