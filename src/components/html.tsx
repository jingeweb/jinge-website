import { isHydrating, watch } from 'jinge';

/** The content pipeline localizes links and supplies trusted highlighted HTML. */
export function Html(props: { html: string; className?: string }) {
  let element: HTMLDivElement | undefined;
  function attach(node?: HTMLDivElement) {
    element = node;
    if (node && !isHydrating()) node.innerHTML = props.html;
  }
  watch(props, 'html', () => {
    if (element) element.innerHTML = props.html;
  });
  return <div ref={attach} data-jg-opaque="" className={props.className ?? ''} />;
}
