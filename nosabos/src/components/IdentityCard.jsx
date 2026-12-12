import React, { useState, useEffect } from "react";
import styled from "@emotion/styled";
import { keyframes, css } from "@emotion/react";

// Define the animation for the subtle swirl
const subtleSwirl = keyframes`
  0% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0% 50%;
  }
`;

// Define the animation for number change
const numberChange = keyframes`
  0% { transform: scale(1); }
  50% { transform: scale(1.05); }
  100% { transform: scale(1); }
`;

const getCardMetric = (sizeVariant, metric) => {
  const presets = {
    default: {
      maxWidth: "400px",
      height: "250px",
      flipHeight: "525px",
      padding: "20px",
      numberSize: "1.2em",
      letterSpacing: "2px",
      holderSize: "0.8em",
      chipPadding: 24,
    },
    soft: {
      maxWidth: "256px",
      height: "168px",
      flipHeight: "344px",
      padding: "12px",
      numberSize: "0.83em",
      letterSpacing: "1px",
      holderSize: "0.6em",
      chipPadding: 14,
      chipHeight: "16px",
      chipFontSize: "0.75em",
    },
    compact: {
      maxWidth: "260px",
      height: "170px",
      flipHeight: "340px",
      padding: "12px",
      numberSize: "0.84em",
      letterSpacing: "1px",
      holderSize: "0.62em",
      chipPadding: 13,
      chipHeight: "16px",
      chipFontSize: "0.76em",
    },
  };

  return presets[sizeVariant]?.[metric] ?? presets.default[metric];
};

// Create a CardContainer styled component with conditional styles based on theme
const CardContainer = styled.div`
  text-shadow: 0px 0.25px 0px black;
  width: 100%;
  max-width: ${({ $sizeVariant }) => getCardMetric($sizeVariant, "maxWidth")};
  height: ${({ flip, $sizeVariant }) =>
    flip
      ? getCardMetric($sizeVariant, "flipHeight")
      : getCardMetric($sizeVariant, "height")};
  border-radius: 16px;
  perspective: 1000px;
  transition: 0.65s all ease-in-out;
`;

const CardInner = styled.div`
  width: 100%;
  height: 100%;
  position: relative;
  transform-style: preserve-3d;
  transition: transform 0.6s;
  ${({ flip }) =>
    flip &&
    css`
      transform: rotateY(180deg);
    `}
`;

const CardFace = styled.div`
  position: absolute;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  border-radius: 16px;
  ${({ $cardTheme }) =>
    $cardTheme === "web5"
      ? css`
          background: linear-gradient(135deg, #2c2c2c, #1a1a1a, #0f0f0f);
          background-size: 200% 200%;
          animation: ${subtleSwirl} 6s ease infinite;
          color: yellow;
          font-family: "IBM Plex Mono";
          font-size: 0.8em;
        `
      : $cardTheme === "nostr"
      ? css`
          background: linear-gradient(135deg, #ff6f91, #d783ff, #c471ed);
          background-size: 200% 200%;
          animation: ${subtleSwirl} 6s ease infinite;
          color: #fff;
          font-family: "IBM Plex Mono";
          font-size: 1.2em;
        `
      : $cardTheme === "cashu"
      ? css`
          background: linear-gradient(135deg, #004e92, #2ec6f0);
          background-size: 200% 200%;
          animation: ${subtleSwirl} 6s ease infinite;
          color: #fff;
          font-family: "Avenir";
          font-size: 1.2em;
        `
      : $cardTheme === "BTC"
      ? css`
          background: linear-gradient(135deg, #f0f0f0, #d0d0d0, #b0b0b0);
          background-size: 200% 200%;
          animation: ${subtleSwirl} 6s ease infinite;
          color: #333;
          font-family: "Avenir";
          font-size: 1.2em;
        `
      : css`
          background: linear-gradient(135deg, #f9a825, #ff7043, #ffb300);
          background-size: 200% 200%;
          animation: ${subtleSwirl} 6s ease infinite;
          color: #fff;
          font-family: "IBM Plex Mono";
          font-size: 1.2em;
        `}
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: ${({ $sizeVariant }) => getCardMetric($sizeVariant, "padding")};
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
`;

const CardBack = styled(CardFace)`
  scrollbar-width: none;
  transform: rotateY(180deg);
  display: flex;
  justify-content: center;
  padding: 20px;
  text-align: center;
  overflow-y: auto;
`;

const CardNumber = styled.div`
  font-size: ${({ $sizeVariant }) => getCardMetric($sizeVariant, "numberSize")};
  letter-spacing: ${({ $sizeVariant }) =>
    getCardMetric($sizeVariant, "letterSpacing")};
  animation: ${({ animate }) =>
    animate
      ? css`
          ${numberChange} 0.5s ease
        `
      : "none"};
`;

const CardHolder = styled.div`
  font-size: ${({ $sizeVariant }) => getCardMetric($sizeVariant, "holderSize")};
  font-family: Avenir;
  line-height: 1.25;
`;

const CopyButton = styled.button`
  transition: 0.23s all ease-in-out;
  margin-top: 5px;
  padding: 0px 20px;
  border: none;
  border-radius: 5px;
  background-color: transparent;
  color: ${({ $cardTheme, copied }) =>
    copied
      ? "gold"
      : $cardTheme === "web5"
      ? "cyan"
      : $cardTheme === "nostr"
      ? "#ff42b7"
      : $cardTheme === "cashu"
      ? "#00bfff"
      : $cardTheme === "BTC"
      ? "#333"
      : "#ffb300"};
  cursor: pointer;
  font-family: "Bungee";
  animation: ${subtleSwirl} 6s ease infinite;
`;

export const IdentityCard = ({
  number,
  name,
  theme = "default",
  animateOnChange = false,
  realValue = null,
  totalBalance,
  sizeVariant = "default",
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [prevNumber, setPrevNumber] = useState(number);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    if (animateOnChange && number !== prevNumber) {
      setAnimate(true);
      setTimeout(() => setAnimate(false), 250); // Duration of the animation
      setPrevNumber(number);
    }
  }, [number, animateOnChange, prevNumber]);

  const handleCopy = (theme) => {
    let num = realValue || number;
    if (realValue && theme === "cashu") {
      window
        .open(`https://wallet.cashu.me/?token=${realValue}`, "_blank")
        .focus();
    } else {
      if (theme === "web5") num = localStorage.getItem("uniqueId");
      if (theme === "nostr") num = localStorage.getItem("local_npub");
      if (theme === "BTC") num = localStorage.getItem("address");

      navigator.clipboard.writeText(num).then(
        () => {
          setCopied(true); // Change button color to gold
          setTimeout(() => setCopied(false), 2000); // Revert color after 2 seconds
        },
        (err) => {
          console.error("Could not copy text: ", err);
        }
      );
    }
  };

  const cashuContent = (
    <div
      className="info_box"
      style={{
        textAlign: "left",
      }}
    >
      Redeem these!
    </div>
  );

  const bitcoinContent = (
    <div
      className="info_box"
      style={{
        textAlign: "left",
      }}
    >
      This code is an address that you can use to send Bitcoin from your Cash
      App. This is an experimental feature that will have you deposit $0.10
      worth of Bitcoin. The app is designed to charge you 10 Bitcoin cents
      called sats. Depositing 10 cents USD of sats grants you about 100 charges
      of the app. QR codes soon!
      <a
        target="_blank"
        href="https://primal.net/p/npub1mgt5c7qh6dm9rg57mrp89rqtzn64958nj5w9g2d2h9dng27hmp0sww7u2v"
      >
        you'll be connected to a shared account with rox.
      </a>
    </div>
  );

  const nostrContent = (
    <div
      className="info_box"
      style={{
        textAlign: "left",
      }}
    >
      You will create an account using the nostr protocol when you create a
      name. The nostr protocol lets you own your own social network and allows
      you to choose how you receive and publish content. It uses a public key
      (your ID) and a secret key (your password) to manage identity. Without a
      name,{" "}
      <a
        target="_blank"
        href="https://primal.net/p/npub1mgt5c7qh6dm9rg57mrp89rqtzn64958nj5w9g2d2h9dng27hmp0sww7u2v"
      >
        you'll be connected to a shared account with rox.
      </a>
    </div>
  );

  const web5Content = (
    <div
      className="info_box"
      style={{
        textAlign: "left",
      }}
    >
      Your identity wallet manages the data that can migrate to other platforms,
      services or applications. Different identities are used to manage
      different networks. <br />
      <br />
      <b>
        Make sure to save your ID somewhere else so you can migrate your profile
        to your preferred social media or browser. If you lose this ID, you lose
        your account since your identity is anonymous with rox.
        <br />
        <br />
        Don't trust, verify:{" "}
        <a href="https://github.com/RobotsBuildingEducation/RobotsBuildingEducation/blob/main/app/src/ProofOfWork/ActionBar/IdentityWallet/IdentityWallet.tsx">
          the code
        </a>
      </b>
    </div>
  );

  return (
    <CardContainer flip={isFlipped} $sizeVariant={sizeVariant}>
      <CardInner flip={isFlipped}>
        <CardFace $cardTheme={theme} $sizeVariant={sizeVariant}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <CardNumber animate={animate} $sizeVariant={sizeVariant}>
              {number}
            </CardNumber>
            {/* <CopyButton
              onMouseDown={() => handleCopy(theme)}
              theme={theme}
              copied={copied}
            >
              <CopyButtonIcon
                style={{ transition: "0.23s all ease-in-out" }}
                color={
                  copied
                    ? "gold"
                    : theme === "web5"
                      ? "cyan"
                      : theme === "nostr"
                        ? "#ffdef3"
                        : theme === "cashu"
                          ? "#00bfff"
                          : theme === "BTC"
                            ? "#333"
                            : "#ffb300"
                }
              />
            </CopyButton> */}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <div>
              <CardHolder $sizeVariant={sizeVariant}>
                <b>{name}</b>
              </CardHolder>
            </div>
            <div>
              <div
                style={{
                  height: getCardMetric(sizeVariant, "chipHeight") || "20px",
                  backgroundColor:
                    theme === "web5"
                      ? "black"
                      : theme === "nostr"
                      ? "#DB80F4"
                      : theme === "cashu"
                      ? "#004e92"
                      : theme === "BTC"
                      ? "#d0d0d0"
                      : "#ffb300",
                  borderRadius: "5px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",

                  fontFamily: "Avenir",
                  fontSize:
                    getCardMetric(sizeVariant, "chipFontSize") || "1em",
                  color:
                    theme === "web5"
                      ? "cyan"
                      : theme === "nostr"
                      ? "white"
                      : "black",
                  padding: getCardMetric(sizeVariant, "chipPadding"),
                  cursor: "inherit",
                }}
                // onMouseDown={() => setIsFlipped(true)}
              >
                <b>{"BTC"}</b>
              </div>
            </div>
          </div>
        </CardFace>
        <CardBack $cardTheme={theme}>
          <div style={{ height: "100%", padding: 12 }}>
            {theme === "web5"
              ? web5Content
              : theme === "BTC"
              ? bitcoinContent
              : theme === "cashu"
              ? cashuContent
              : nostrContent}
            <br />
            <button onMouseDown={() => setIsFlipped(false)}>Back</button>
            <br />
            <br />
          </div>
        </CardBack>
      </CardInner>
    </CardContainer>
  );
};
