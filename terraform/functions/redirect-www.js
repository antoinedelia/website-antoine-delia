function handler(event) {
    var request = event.request;

    if (request.headers.host && request.headers.host.value === '${www_domain_name}') {
        return {
            statusCode: 301,
            statusDescription: 'Moved Permanently',
            headers: { location: { value: 'https://${domain_name}' + request.uri } }
        };
    }

    return request;
}
