import './styles/main.css'
import { initSearch } from './search.js'
import { initRouter } from './router.js'

initSearch(document.getElementById('global-search'))
initRouter(document.getElementById('app'))

/* SW 注册（推广自标杆 architect-exam-learning app.js:996-998，OPT-01）
   './sw.js' 相对文档解析：base './' 下即 /felearn/sw.js */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}
