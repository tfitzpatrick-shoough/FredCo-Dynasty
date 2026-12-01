import {store} from '../../lib/store.mjs';
import {reviewSpecial} from '../../lib/special-approval.mjs';
export default req=>reviewSpecial(req,store());
