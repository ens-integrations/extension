import { JsonRpcProvider } from "@ethersproject/providers"
// Loads the ENS patch, which replaces the `namehash` in ethers' `utils`.
import "../ens"
import rnsResolver from "../rns"
import { ROOTSTOCK } from "../../../../constants"

describe("RNS resolver", () => {
  const originalSend = JsonRpcProvider.prototype.send

  afterEach(() => {
    JsonRpcProvider.prototype.send = originalSend
  })

  it("looks up the same record whatever the capitalization of the name", async () => {
    const registryCalls: string[] = []
    JsonRpcProvider.prototype.send = async (
      method: string,
      params: { data: string }[],
    ) => {
      if (method === "eth_chainId") {
        return "0x1e"
      }
      registryCalls.push(params[0].data)
      // The zero address: the name has no resolver.
      return `0x${"0".repeat(64)}`
    }

    const resolver = rnsResolver()
    await resolver.lookUpAddressForName({
      name: "alice.rsk",
      network: ROOTSTOCK,
    })
    await resolver.lookUpAddressForName({
      name: "Alice.rsk",
      network: ROOTSTOCK,
    })

    expect(registryCalls).toHaveLength(2)
    expect(registryCalls[1]).toEqual(registryCalls[0])
  })
})
