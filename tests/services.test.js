import test from 'node:test';
import assert from 'node:assert/strict';
import {MockAgent,setGlobalDispatcher,getGlobalDispatcher} from 'undici';
import {store} from '../lib/services.js';

test('private reads request uncompressed bytes and preserve the conditional-write ETag',async()=>{
  const previousDispatcher=getGlobalDispatcher();
  const previousToken=process.env.BLOB_READ_WRITE_TOKEN;
  const mock=new MockAgent();mock.disableNetConnect();setGlobalDispatcher(mock);
  process.env.BLOB_READ_WRITE_TOKEN='vercel_blob_rw_teststore_test';
  try{
    const pool=mock.get('https://teststore.private.blob.vercel-storage.com');
    pool.intercept({path:'/inquiry.json?cache=0',method:'GET',headers:{'accept-encoding':'identity'}})
      .reply(200,{notification:{status:'pending'}},{headers:{'content-type':'application/json',etag:'"record-version"'}});
    const result=await store.read('inquiry.json');
    assert.deepEqual(result.value,{notification:{status:'pending'}});
    assert.equal(result.etag,'"record-version"');
    mock.assertNoPendingInterceptors();
  }finally{
    setGlobalDispatcher(previousDispatcher);
    if(previousToken===undefined)delete process.env.BLOB_READ_WRITE_TOKEN;else process.env.BLOB_READ_WRITE_TOKEN=previousToken;
    await mock.close();
  }
});
