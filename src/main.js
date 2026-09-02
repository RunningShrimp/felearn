import './styles/main.css'
import { initSearch } from './search.js'
import { initRouter } from './router.js'

initSearch(document.getElementById('global-search'))
initRouter(document.getElementById('app'))
