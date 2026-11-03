// Prefixes root-relative markdown links ("/rl/ppo/") with the site base path,
// so content can link between pages without hard-coding "/learning-stack".
export function remarkBaseLinks({ base }) {
	const prefix = base.replace(/\/$/, '');
	const visit = (node) => {
		if (
			(node.type === 'link' || node.type === 'definition') &&
			typeof node.url === 'string' &&
			node.url.startsWith('/') &&
			!node.url.startsWith('//') &&
			!node.url.startsWith(prefix + '/')
		) {
			node.url = prefix + node.url;
		}
		if (node.children) node.children.forEach(visit);
	};
	return (tree) => visit(tree);
}
