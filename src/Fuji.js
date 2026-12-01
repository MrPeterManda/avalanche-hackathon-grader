/**
 * Avalanche Fuji testnet, read only, over the public JSON-RPC endpoint.
 * The endpoint is fixed in Config.js; nothing a team types can change it.
 */

function fujiRpc_(method, params) {
  var lastError;
  for (var attempt = 1; attempt <= FUJI.attempts; attempt++) {
    try {
      var res = UrlFetchApp.fetch(FUJI.rpcUrl, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({ jsonrpc: '2.0', id: 1, method: method, params: params }),
        muteHttpExceptions: true,
      });
      if (res.getResponseCode() !== 200) throw new Error('Fuji RPC returned ' + res.getResponseCode());
      var body = JSON.parse(res.getContentText());
      if (body.error) throw new Error('Fuji RPC error ' + (body.error.code || ''));
      return body.result;
    } catch (err) {
      lastError = err;
      if (attempt < FUJI.attempts) Utilities.sleep(700 * attempt);
    }
  }
  throw lastError;
}

/** True when there is contract code at the address. */
function hasContractCode_(address) {
  var code = fujiRpc_('eth_getCode', [address, 'latest']);
  return Boolean(code) && code !== '0x';
}

/**
 * Checks each transaction: it must exist, have succeeded, and have been sent
 * to the team's own contract. Returns the count that pass and a note for each
 * that does not.
 */
function checkTransactions_(hashes, contract) {
  var result = { successful: 0, notes: [] };
  hashes.slice(0, FUJI.maxTransactionsChecked).forEach(function (hash) {
    var short = hash.slice(0, 12);
    try {
      var receipt = fujiRpc_('eth_getTransactionReceipt', [hash]);
      if (!receipt) result.notes.push('Transaction not found on Fuji: ' + short);
      else if (receipt.status !== '0x1') result.notes.push('Transaction failed: ' + short);
      else if (String(receipt.to || '').toLowerCase() !== contract)
        result.notes.push('Transaction not sent to the contract: ' + short);
      else result.successful++;
    } catch (err) {
      result.notes.push('Transaction check error: ' + err.message);
    }
  });
  return result;
}
