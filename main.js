class DataManager {
    constructor(url = 'https://jsonplaceholder.typicode.com') {
    this.url = url;
    this.cache = new Map();
    this.controllers = new Map();
}

    async fetch(endpoint, retries = 3) {
    if (this.cache.has(endpoint)) return this.cache.get(endpoint);

    this.controllers.get(endpoint)?.abort();
    const controller = new AbortController();
    this.controllers.set(endpoint, controller);

    for (let i = 0; i < retries; i++) {
    try {
        const res = await fetch(`${this.url}/${endpoint}`, {signal: controller.signal});
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        this.cache.set(endpoint, data);
        return data;
    } catch (e) {
        if (e.name === 'AbortError' || i === retries - 1) throw e;
        await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
    }
    }

    posts(page = 1, limit = 10) {
    return this.fetch(`posts?_start=${(page-1)*limit}&_limit=${limit}`);
}

    async filter(endpoint, fn) {
    return (await this.fetch(endpoint)).filter(fn);
}

    async sort(endpoint, fn) {
    return [...await this.fetch(endpoint)].sort(fn);
}

    debounce(fn, ms = 300) {
    let t;
    return (...args) => (clearTimeout(t), t = setTimeout(() => fn(...args), ms));
}
}

const dm = new DataManager();

(async () => {
try {
    console.log('Posts:', await dm.posts(1, 3));
    console.log('Filtered:', (await dm.filter('posts', p => p.userId === 1)).length);
    console.log('Sorted:', (await dm.sort('posts', (a,b) => a.title.localeCompare(b.title))).slice(0,2));

    const search = dm.debounce(async q => {
    const users = await dm.fetch('users');
    console.log(`Search "${q}":`, users.filter(u => u.name.includes(q)).map(u => u.name));
    });

    search('Lea');
    setTimeout(() => search('Leanne'), 100);
    } catch (e) {
    console.error('Error:', e.message);
}
})();