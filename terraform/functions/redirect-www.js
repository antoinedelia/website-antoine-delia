function handler(event) {
    var request = event.request;
    var uri = request.uri;
    var lang = request.querystring.lang;

    // One address per page: no www, no index.html, and /en/ for English
    // (which used to be ?lang=en)
    if (uri === '/' && lang && lang.value === 'en') {
        uri = '/en/';
    } else if (uri === '/en') {
        uri = '/en/';
    } else if (uri === '/index.html' || uri === '/en/index.html') {
        uri = uri.slice(0, -'index.html'.length);
    }

    var www = request.headers.host && request.headers.host.value === '${www_domain_name}';
    if (www || uri !== request.uri) {
        return {
            statusCode: 301,
            statusDescription: 'Moved Permanently',
            headers: { location: { value: 'https://${domain_name}' + uri } }
        };
    }

    // S3 only knows files, not folders
    if (uri.endsWith('/')) {
        request.uri = uri + 'index.html';
    }
    return request;
}
