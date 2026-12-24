import { JsonRpcProvider } from "@ethersproject/providers"
import ensResolverFor from "../resolvers/ens"
import type ChainService from "../../chain"
import { ETHEREUM, OPTIMISM } from "../../../constants"

const UNIVERSAL_RESOLVER = "0xeeeeeeee14d718c2b47d9923deab1335e144eeee"

/**
 * Creates an ENS resolver whose mainnet provider records the contracts it
 * calls, and answers every call with a revert.
 */
function createResolverWithRecordedCalls() {
  const calledContracts: string[] = []

  const provider = new JsonRpcProvider("http://localhost", 1)
  provider.send = async (method: string, params: { to?: string }[]) => {
    if (method === "eth_chainId") {
      return "0x1"
    }
    if (method === "eth_call" && params[0].to !== undefined) {
      calledContracts.push(params[0].to.toLowerCase())
    }
    throw new Error("execution reverted")
  }

  const resolver = ensResolverFor({
    providerForNetwork: () => provider,
  } as unknown as ChainService)

  return { resolver, calledContracts }
}

describe("ENS resolver", () => {
  it.each([ETHEREUM, OPTIMISM])(
    "starts address lookups at the Universal Resolver on $name",
    async (network) => {
      const { resolver, calledContracts } = createResolverWithRecordedCalls()

      expect(
        await resolver.lookUpAddressForName({ name: "vitalik.eth", network }),
      ).toBeUndefined()
      expect(calledContracts).toEqual([UNIVERSAL_RESOLVER])
    },
  )

  it("starts name lookups at the Universal Resolver", async () => {
    const { resolver, calledContracts } = createResolverWithRecordedCalls()

    expect(
      await resolver.lookUpNameForAddress({
        address: "0xd8da6bf26964af9d7eed9e03e53415d37aa96045",
        network: ETHEREUM,
      }),
    ).toBeUndefined()
    expect(calledContracts).toEqual([UNIVERSAL_RESOLVER])
  })
})
